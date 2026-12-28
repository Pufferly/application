use super::icons::PNG_START;
use crate::backend::api::ApiError;
use crate::minecraft::client;
use base64::Engine;
use base64::engine::general_purpose::STANDARD;
use std::fs::File;
use std::io::{Read, Seek};
use std::path::{Path, PathBuf};
use std::sync::{Mutex, PoisonError};
use tauri::async_runtime::spawn_blocking;
use tauri::{AppHandle, Manager};
use zip::ZipArchive;

const ASSETS_DIR: &str = "assets/minecraft/";

static ARCHIVE: Mutex<Option<ZipArchive<File>>> = Mutex::new(None);

pub fn unavailable() -> ApiError {
    ApiError::local("game-files-unavailable")
}

pub async fn jar(app: &AppHandle) -> Result<PathBuf, ApiError> {
    let dir = app.path().app_cache_dir().map_err(|_| unavailable())?;
    client::jar(&dir).await.ok_or_else(unavailable)
}

pub fn with_archive<T>(jar: &Path, read: impl FnOnce(&mut ZipArchive<File>) -> T) -> Option<T> {
    let mut opened = ARCHIVE.lock().unwrap_or_else(PoisonError::into_inner);
    if opened.is_none() {
        *opened = ZipArchive::new(File::open(jar).ok()?).ok();
    }
    opened.as_mut().map(read)
}

pub fn read_asset<R: Read + Seek>(archive: &mut ZipArchive<R>, name: &str) -> Option<String> {
    let mut content = Vec::new();
    archive.by_name(&format!("{ASSETS_DIR}{name}")).ok()?.read_to_end(&mut content).ok()?;
    if name.ends_with(".png") {
        Some(format!("{PNG_START}{}", STANDARD.encode(content)))
    } else {
        String::from_utf8(content).ok()
    }
}

fn read_assets(jar: &Path, names: &[String]) -> Option<Vec<Option<String>>> {
    with_archive(jar, |archive| names.iter().map(|name| read_asset(archive, name)).collect())
}

#[tauri::command]
pub async fn get_game_assets(app: AppHandle, names: Vec<String>) -> Result<Vec<Option<String>>, ApiError> {
    let jar = jar(&app).await?;
    spawn_blocking(move || read_assets(&jar, &names)).await.ok().flatten().ok_or_else(unavailable)
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::{Cursor, Write};
    use zip::ZipWriter;
    use zip::write::SimpleFileOptions;

    #[test]
    fn reads_only_the_assets_of_the_game() {
        let mut writer = ZipWriter::new(Cursor::new(Vec::new()));
        for (name, content) in [("assets/minecraft/items/apple.json", "{}"), ("assets/minecraft/a.png", "abc"), ("secret.json", "x")] {
            writer.start_file(name, SimpleFileOptions::default()).unwrap();
            writer.write_all(content.as_bytes()).unwrap();
        }
        let mut archive = ZipArchive::new(writer.finish().unwrap()).unwrap();
        assert_eq!(read_asset(&mut archive, "items/apple.json").as_deref(), Some("{}"));
        assert_eq!(read_asset(&mut archive, "a.png").as_deref(), Some("data:image/png;base64,YWJj"));
        assert_eq!(read_asset(&mut archive, "../../secret.json"), None);
    }
}