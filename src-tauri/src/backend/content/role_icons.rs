use crate::application::storage::saved::Saved;
use crate::backend::api::{self, ApiError};
use crate::backend::images::ServerImages;
use crate::backend::live::Live;
use std::collections::HashMap;
use tauri::{AppHandle, Manager};

const IMAGES: ServerImages = ServerImages::of("role-icons/images");
const KNOWN_ICONS: Saved<RoleIcons> = Saved::file("role-icons/list.json");

type RoleIcons = HashMap<String, String>;

async fn paths(app: &AppHandle) -> Result<RoleIcons, ApiError> {
    let known = KNOWN_ICONS.read(app);
    if app.state::<Live>().state().topics.is_empty() {
        return Ok(known.unwrap_or_default());
    }
    match api::get::<RoleIcons>("role-icons", None).await {
        Ok(icons) => {
            if known.as_ref() != Some(&icons) {
                KNOWN_ICONS.save(app, &icons);
                IMAGES.keep_only(app, icons.values().filter_map(|path| IMAGES.id_of(path)).collect());
            }
            Ok(icons)
        }
        Err(error) => known.ok_or(error)
    }
}

#[tauri::command]
pub async fn get_role_icons(app: AppHandle) -> Result<RoleIcons, ApiError> {
    let mut icons = RoleIcons::new();
    for (role, path) in paths(&app).await? {
        if let Ok(image) = IMAGES.load_path(&app, &path).await {
            icons.insert(role, image);
        }
    }
    Ok(icons)
}