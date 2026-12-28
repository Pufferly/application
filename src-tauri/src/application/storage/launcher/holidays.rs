use crate::application::storage::files;
use crate::application::storage::saved::Saved;
use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;
use tauri::AppHandle;
use uuid::Uuid;

const ICON_FILE_NAME: &str = "holidays/icon.ico";

pub const HOLIDAY_ICON: Saved<SavedIcon> = Saved::file("holidays/icon.json");

#[derive(PartialEq, Deserialize, Serialize)]
pub struct SavedIcon {
    pub id: Uuid,
    pub until: u64
}

pub fn icon_path(app: &AppHandle) -> Option<PathBuf> {
    files::path_of(app, ICON_FILE_NAME)
}

pub fn save_icon(app: &AppHandle, icon: &SavedIcon, content: &[u8]) -> Option<PathBuf> {
    let path = icon_path(app)?;
    files::save(&path, content).ok()?;
    HOLIDAY_ICON.save(app, icon);
    Some(path)
}

pub fn forget_icon(app: &AppHandle) {
    HOLIDAY_ICON.remove(app);
    if let Some(path) = icon_path(app) {
        let _ = fs::remove_file(path);
    }
}