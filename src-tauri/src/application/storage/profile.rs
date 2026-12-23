use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;
use tauri::{AppHandle, Manager};

const FILE_NAME: &str = "account.json";

#[derive(Clone, Debug, PartialEq, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Profile {
    pub id: String,
    pub nickname: Option<String>,
    pub minecraft_name: Option<String>,
    pub minecraft_uuid: Option<String>
}

fn path(app: &AppHandle) -> Option<PathBuf> {
    app.path().app_data_dir().ok().map(|dir| dir.join(FILE_NAME))
}

pub fn read(app: &AppHandle) -> Option<Profile> {
    serde_json::from_slice(&fs::read(path(app)?).ok()?).ok()
}

pub fn save(app: &AppHandle, profile: &Profile) {
    if let (Some(path), Ok(text)) = (path(app), serde_json::to_vec(profile)) {
        let _ = path.parent().map(fs::create_dir_all);
        let _ = fs::write(path, text);
    }
}

pub fn remove(app: &AppHandle) {
    if let Some(path) = path(app) {
        let _ = fs::remove_file(path);
    }
}