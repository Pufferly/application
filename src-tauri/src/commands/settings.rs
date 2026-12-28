use crate::application::discord;
use crate::application::storage::launcher::settings::{SETTINGS, Settings, most_ram_mb};
use serde::Serialize;
use tauri::{AppHandle, Manager};

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SettingsInfo {
    settings: Settings,
    most_ram_mb: u64,
    game_folder: String
}

#[tauri::command(async)]
pub fn get_settings(app: AppHandle) -> SettingsInfo {
    let most_ram_mb = most_ram_mb();
    SettingsInfo {
        settings: SETTINGS.read(&app).unwrap_or_default().checked(most_ram_mb),
        most_ram_mb,
        game_folder: app.path().app_data_dir().map(|dir| dir.display().to_string()).unwrap_or_default()
    }
}

#[tauri::command(async)]
pub fn save_settings(app: AppHandle, settings: Settings) {
    SETTINGS.save(&app, &settings.checked(most_ram_mb()));
    discord::refresh(&app);
}