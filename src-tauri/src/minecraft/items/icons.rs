use std::collections::HashMap;
use std::path::{Path, PathBuf};
use std::{fs, io};
use tauri::{AppHandle, Manager};

pub const PNG_START: &str = "data:image/png;base64,";
const ICONS_DIR: &str = "item-icons-1";
const LARGEST_ICON: usize = 64 * 1024;

pub fn is_item(name: &str) -> bool {
    !name.is_empty() && name.bytes().all(|byte| byte.is_ascii_lowercase() || byte.is_ascii_digit() || b"_".contains(&byte))
}

fn is_icon(image: &str) -> bool {
    image.starts_with(PNG_START) && image.len() <= LARGEST_ICON
}

fn dir_of(app: &AppHandle) -> Option<PathBuf> {
    app.path().app_cache_dir().ok().map(|dir| dir.join(ICONS_DIR))
}

fn read(dir: &Path, item: &str) -> Option<String> {
    fs::read_to_string(dir.join(item)).ok().filter(|image| is_icon(image))
}

fn save(dir: &Path, item: &str, image: &str) -> io::Result<()> {
    let draft = dir.join(format!("{item}.new"));
    fs::write(&draft, image)?;
    fs::rename(draft, dir.join(item))
}

#[tauri::command(async)]
pub fn get_item_icons(app: AppHandle, items: Vec<String>) -> Vec<Option<String>> {
    let dir = dir_of(&app);
    items.iter().map(|item| is_item(item).then(|| read(dir.as_ref()?, item))?).collect()
}

#[tauri::command(async)]
pub fn save_item_icons(app: AppHandle, icons: HashMap<String, String>) {
    let Some(dir) = dir_of(&app).filter(|dir| fs::create_dir_all(dir).is_ok()) else { return };
    for (item, image) in icons.iter().filter(|(item, image)| is_item(item) && is_icon(image)) {
        let _ = save(&dir, item, image);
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

    #[test]
    fn finds_saved_pictures() {
        let dir = std::env::temp_dir().join(format!("pufferly-{}", uuid::Uuid::new_v4()));
        fs::create_dir_all(&dir).unwrap();
        save(&dir, "apple", "data:image/png;base64,AA==").unwrap();
        fs::write(dir.join("cake"), "").unwrap();
        assert_eq!(read(&dir, "apple").as_deref(), Some("data:image/png;base64,AA=="));
        assert_eq!((read(&dir, "cake"), read(&dir, "tnt")), (None, None));
        fs::remove_dir_all(dir).unwrap();
    }
}