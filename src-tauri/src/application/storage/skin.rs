use std::fs;
use std::path::PathBuf;
use tauri::{AppHandle, Manager};

const FILE_NAME: &str = "skin.png";

fn path(app: &AppHandle) -> Option<PathBuf> {
    app.path().app_data_dir().ok().map(|dir| dir.join(FILE_NAME))
}

pub fn read(app: &AppHandle) -> Option<Vec<u8>> {
    fs::read(path(app)?).ok()
}

pub fn save(app: &AppHandle, skin: Option<&[u8]>) {
    let Some(path) = path(app) else { return };
    let _ = match skin {
        Some(image) => fs::write(path, image),
        None => fs::remove_file(path)
    };
}