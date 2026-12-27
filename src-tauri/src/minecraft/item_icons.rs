use crate::application::storage::files;
use std::fs;
use std::path::PathBuf;
use tauri::{AppHandle, Manager};

pub const PNG_START: &str = "data:image/png;base64,";
const ICONS_DIR: &str = "item-icons-1";
const LARGEST_ICON: usize = 64 * 1024;

fn is_item(name: &str) -> bool {
    !name.is_empty() && name.bytes().all(|byte| byte.is_ascii_lowercase() || byte.is_ascii_digit() || byte == b'_')
}

fn is_icon(image: &str) -> bool {
    image.starts_with(PNG_START) && image.len() <= LARGEST_ICON
}

fn path_of(app: &AppHandle, item: &str) -> Option<PathBuf> {
    let dir = app.path().app_cache_dir().ok()?;
    is_item(item).then(|| dir.join(ICONS_DIR).join(item))
}

#[tauri::command(async)]
pub fn get_item_icon(app: AppHandle, item: String) -> Option<String> {
    fs::read_to_string(path_of(&app, &item)?).ok().filter(|image| is_icon(image))
}

#[tauri::command(async)]
pub fn save_item_icon(app: AppHandle, item: String, image: String) {
    if let Some(path) = path_of(&app, &item).filter(|_| is_icon(&image)) {
        let _ = files::save(&path, image);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn keeps_only_pictures_of_items() {
        assert!(is_item("diamond_sword") && is_item("music_disc_13"));
        assert!(!is_item("../x") && !is_item("") && !is_item("Diamond") && !is_item("con:"));
        assert!(is_icon("data:image/png;base64,AA==") && !is_icon("data:image/svg+xml;base64,AA=="));
        assert!(!is_icon(&format!("{PNG_START}{}", "A".repeat(LARGEST_ICON))));
    }
}