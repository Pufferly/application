use crate::application::storage::files;
use std::fs;
use tauri::AppHandle;

const FILE_NAME: &str = "skin.png";

pub fn read(app: &AppHandle) -> Option<Vec<u8>> {
    fs::read(files::path_of(app, FILE_NAME)?).ok()
}

pub fn save(app: &AppHandle, skin: Option<&[u8]>) {
    let Some(path) = files::path_of(app, FILE_NAME) else { return };
    let _ = match skin {
        Some(image) => files::save(&path, image),
        None => fs::remove_file(path)
    };
}