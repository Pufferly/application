pub mod activities;
mod arguments;
mod closing;
mod download;
mod failure;
pub mod folders;
mod java;
mod memory;
mod player;
mod process;
mod rules;
mod unpack;
mod version;

use crate::application::storage::settings::{AfterLaunch, SETTINGS, Settings, most_ram_mb};
use crate::application::ui::windows;
use crate::backend::account::Account;
use crate::backend::api::ApiError;
use crate::instances::{self, Instance};
use crate::minecraft::loaders::Loader;
use activities::{Activities, Activity};
use arguments::Launch;
use failure::Failure;
use folders::Folders;
use player::Player;
use rules::OS;
use std::collections::HashMap;
use std::fs;
use std::path::PathBuf;
use tauri::async_runtime::{self, spawn_blocking};
use tauri::{AppHandle, Manager, State};
use tauri_plugin_opener::OpenerExt;
use uuid::Uuid;
use version::VersionDetails;

struct Installed {
    details: VersionDetails,
    java: PathBuf,
    game_assets: PathBuf
}

async fn install(folders: &Folders, version: &str, instance: PathBuf, show: impl Fn(u64, u64)) -> Result<Installed, Failure> {
    let details = version::load(folders, version).await?;
    let assets_dir = folders.assets();
    let (assets, java) = tokio::try_join!(details.load_assets(&assets_dir), java::load(folders, &details))?;
    let mut files = details.files(folders, version, &assets);
    files.extend(java.files);
    let missing = download::missing(files).await;
    if !missing.is_empty() {
        download::all(&missing, show).await?;
    }
    let libraries = folders.libraries();
    let native_jars: Vec<_> = details.used_libraries().filter_map(|library| library.natives(OS, &libraries)).map(|file| file.path).collect();
    let (natives, index) = (folders.natives(version), details.asset_index.id.clone());
    let unpacking = spawn_blocking(move || {
        unpack::natives(&native_jars, &natives)?;
        unpack::assets(&assets, &assets_dir, &index, &instance)
    });
    let game_assets = unpacking.await.map_err(|_| Failure::NotSaved)??;
    Ok(Installed { details, java: java.executable, game_assets })
}

fn launch_arguments(folders: &Folders, instance: &Instance, installed: &Installed, player: &Player, settings: &Settings) -> Vec<String> {
    let version = instance.minecraft_version.as_str();
    let (client, natives, libraries, assets) = (folders.client(version), folders.natives(version), folders.libraries(), folders.assets());
    let details = &installed.details;
    let jars = details.used_libraries().filter_map(|library| library.jar(&libraries)).map(|file| file.path);
    let log_settings = details.log_file(&assets).map(|file| file.path);
    let launch = Launch {
        details,
        version,
        player,
        classpath: jars.chain([client.clone()]).map(|path| path.to_string_lossy().into_owned()).collect(),
        client: &client,
        natives: &natives,
        libraries: &libraries,
        assets: &assets,
        game_assets: &installed.game_assets,
        instance: &folders.instance(instance.id),
        log_settings: log_settings.as_deref(),
        ram_mb: if settings.is_ram_auto { memory::enough_mb(version, most_ram_mb()) } else { settings.ram_mb },
        size: (!settings.is_fullscreen).then_some((settings.window_width, settings.window_height))
    };
    launch.arguments()
}

async fn play(app: &AppHandle, folders: &Folders, instance: &Instance, player: &Player, stop: &tokio::sync::Notify) -> Result<(), Failure> {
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
    let arguments = launch_arguments(folders, instance, &installed, player, &settings);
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