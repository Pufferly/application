use super::files::{read_json, save_json};
use serde::Serialize;
use serde::de::DeserializeOwned;
use std::path::PathBuf;
use tauri::{AppHandle, Manager};

const FILE_NAME: &str = "popular-packs.json";

fn path(app: &AppHandle) -> Option<PathBuf> {
    app.path().app_data_dir().ok().map(|dir| dir.join(FILE_NAME))
}

pub fn read<T: DeserializeOwned>(app: &AppHandle) -> Option<T> {
    read_json(&path(app)?)
}

pub fn save<T: Serialize>(app: &AppHandle, packs: &T) {
    if let Some(path) = path(app) {
        save_json(&path, packs);
    }
}