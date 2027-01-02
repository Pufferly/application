pub mod activities;
pub mod cache;
pub mod failure;
pub mod folders;
pub mod install;
mod launch;
mod playtime;
pub mod sessions;

use crate::application::discord;
use crate::application::storage::launcher::settings::{AfterLaunch, SETTINGS, most_ram_mb};
use crate::application::storage::player::profile::Profile;
use crate::application::ui::windows;
use crate::backend::account::Account;
use crate::backend::api::ApiError;
use crate::instances::{self, Instance};
use crate::microsoft::session;
use activities::{Activities, Activity, Game};
use failure::Failure;
use folders::Folders;
use install::install;
use launch::player::Player;
use launch::{arguments_of, process, skip_welcome};
use playtime::Playtime;
use std::collections::HashMap;
use std::fs;
use tauri::async_runtime;
use tauri::{AppHandle, Manager, State};
use tauri_plugin_opener::OpenerExt;
use tokio::sync::Notify;
use uuid::Uuid;

fn microsoft_failure(error: &ApiError) -> Option<Failure> {
    match error.code.as_str() {
        "minecraft-not-owned" => Some(Failure::MinecraftNotOwned),
        "microsoft-rejected" => Some(Failure::MicrosoftSignIn),
        code if code.starts_with("xbox-") => Some(Failure::MicrosoftSignIn),
        _ => None
    }
}

async fn player_of(app: &AppHandle, profile: &Profile) -> Result<Player, Failure> {
    let offline = || Player::of(profile.clone()).ok_or(Failure::NotStarted);
    let Some(uuid) = &profile.minecraft_uuid else { return offline() };
    match session::open(app, uuid).await {
        Ok(Some(session)) => Ok(Player::online(session)),
        Ok(None) => offline(),
        Err(error) => microsoft_failure(&error).map_or_else(offline, Err)
    }
}

async fn play(app: &AppHandle, folders: &Folders, instance: &Instance, profile: &Profile, stop: &Notify) -> Result<(), Failure> {
    let id = instance.id;
    let game_dir = folders.instance(id);
    let installing = async {
        let activities = app.state::<Activities>();
        let _turn = activities.installing.lock().await;
        install(folders, instance, |activity| activities::change(app, id, activity)).await
    };
    let preparing = async { tokio::try_join!(installing, player_of(app, profile)) };
    let (installed, player) = tokio::select! {
        prepared = preparing => prepared?,
        () = stop.notified() => return Ok(())
    };
    activities::change(app, id, Activity::Launching);
    let settings = SETTINGS.read(app).unwrap_or_default().checked(most_ram_mb());
    let arguments = arguments_of(folders, instance, &installed, &player, &settings);
    let _ = skip_welcome(&game_dir);
    let playtime = Playtime::of(app, &profile.id, id);
    let on_open = || {
        if settings.after_launch != AfterLaunch::Nothing {
            windows::step_aside(app, settings.after_launch == AfterLaunch::Close);
        }
        playtime.open();
    };
    let result = tokio::select! {
        result = process::run(app, id, &installed.java, &arguments, &game_dir, stop, on_open) => result,
        never = playtime.count() => match never {}
    };
    playtime.finish();
    if let Some(token) = &player.token {
        process::hide_in_logs(&game_dir, token);
    }
    result
}

#[tauri::command(async)]
pub fn play_game(app: AppHandle, account: State<'_, Account>, activities: State<'_, Activities>, id: Uuid) -> Result<(), ApiError> {
    let profile = account.profile().ok_or_else(|| ApiError::local("unauthorized"))?;
    let instance = instances::find(&app, &profile.id, id);
    let instance = instance.ok_or_else(|| ApiError::local("not-found"))?;
    let folders = Folders::of(&app).ok_or_else(|| ApiError::local("not-saved"))?;
    let Some(stop) = activities.begin(id, Game::of(&instance)) else { return Ok(()) };
    activities::show(&app);
    let app = app.clone();
    async_runtime::spawn(async move {
        let result = play(&app, &folders, &instance, &profile, &stop).await;
        let activities = app.state::<Activities>();
        activities.end(id, result);
        activities::show(&app);
        discord::refresh(&app);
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

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn only_a_refusal_stops_the_game_and_a_lost_connection_does_not() {
        let failure = |code| microsoft_failure(&ApiError::local(code));
        assert_eq!(failure("microsoft-rejected"), Some(Failure::MicrosoftSignIn));
        assert_eq!(failure("xbox-child"), Some(Failure::MicrosoftSignIn));
        assert_eq!(failure("minecraft-not-owned"), Some(Failure::MinecraftNotOwned));
        assert_eq!(failure("no-connection"), None);
        assert_eq!(failure("microsoft-down"), None);
    }
}