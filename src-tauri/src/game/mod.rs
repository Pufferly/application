pub mod activities;
mod failure;
pub mod folders;
mod install;
mod launch;

use crate::application::storage::launcher::settings::{AfterLaunch, SETTINGS, most_ram_mb};
use crate::application::ui::windows;
use crate::backend::account::Account;
use crate::backend::api::ApiError;
use crate::instances::{self, Instance};
use crate::minecraft::loaders::Loader;
use activities::{Activities, Activity};
use failure::Failure;
use folders::Folders;
use install::install;
use launch::player::Player;
use launch::{arguments_of, process};
use std::collections::HashMap;
use std::fs;
use tauri::async_runtime;
use tauri::{AppHandle, Manager, State};
use tauri_plugin_opener::OpenerExt;
use tokio::sync::Notify;
use uuid::Uuid;

async fn play(app: &AppHandle, folders: &Folders, instance: &Instance, player: &Player, stop: &Notify) -> Result<(), Failure> {
    let id = instance.id;
    let game_dir = folders.instance(id);
    let installing = async {
        let activities = app.state::<Activities>();
        let _turn = activities.installing.lock().await;
        let show = |done, total| activities::change(app, id, Activity::Downloading { done, total });
        install(folders, &instance.minecraft_version, game_dir.clone(), show).await
    };
    let installed = tokio::select! {
        installed = installing => installed?,
        () = stop.notified() => return Ok(())
    };
    activities::change(app, id, Activity::Launching);
    let settings = SETTINGS.read(app).unwrap_or_default().checked(most_ram_mb());
    let arguments = arguments_of(folders, instance, &installed, player, &settings);
    let step_aside = || windows::step_aside(app, settings.after_launch == AfterLaunch::Close);
    process::run(app, id, &installed.java, &arguments, &game_dir, stop, step_aside).await
}

#[tauri::command(async)]
pub fn play_game(app: AppHandle, account: State<'_, Account>, activities: State<'_, Activities>, id: Uuid) -> Result<(), ApiError> {
    let profile = account.profile().ok_or_else(|| ApiError::local("unauthorized"))?;
    let instance = instances::find(&app, &profile.id, id).filter(|instance| instance.loader == Loader::Vanilla);
    let instance = instance.ok_or_else(|| ApiError::local("not-found"))?;
    let player = Player::of(profile).ok_or_else(|| ApiError::local("unauthorized"))?;
    let folders = Folders::of(&app).ok_or_else(|| ApiError::local("not-saved"))?;
    let Some(stop) = activities.begin(id) else { return Ok(()) };
    activities::show(&app);
    let app = app.clone();
    async_runtime::spawn(async move {
        let result = play(&app, &folders, &instance, &player, &stop).await;
        let activities = app.state::<Activities>();
        activities.end(id, result);
        activities::show(&app);
        if !activities.has_games() {
            windows::come_back(&app);
        }
    });
    Ok(())
}

#[tauri::command]
pub fn stop_game(activities: State<'_, Activities>, id: Uuid) {
    activities.stop(id);
}

#[tauri::command]
pub fn get_game_activities(activities: State<'_, Activities>) -> HashMap<Uuid, Activity> {
    activities.list()
}

#[tauri::command(async)]
pub fn open_game_logs(app: AppHandle, id: Uuid) -> Result<(), ApiError> {
    let logs = Folders::of(&app).map(|folders| process::logs_of(&folders.instance(id))).ok_or_else(|| ApiError::local("not-found"))?;
    fs::create_dir_all(&logs).map_err(|_| ApiError::local("not-saved"))?;
    app.opener().open_path(logs.to_string_lossy(), None::<&str>).map_err(|_| ApiError::local("not-found"))
}