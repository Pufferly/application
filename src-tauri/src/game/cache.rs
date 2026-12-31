use super::activities::Activities;
use super::folders::Folders;
use crate::backend::api::ApiError;
use std::fs;
use std::io;
use std::path::{Path, PathBuf};
use tauri::async_runtime::spawn_blocking;
use tauri::{AppHandle, State};

fn size_of(dir: &Path) -> u64 {
    let Ok(entries) = fs::read_dir(dir) else { return 0 };
    let sizes = entries.flatten().map(|entry| match entry.metadata() {
        Ok(details) if details.is_dir() => size_of(&entry.path()),
        Ok(details) if details.is_file() => details.len(),
        _ => 0
    });
    sizes.sum()
}

fn put_back(moved: &[(PathBuf, PathBuf)]) {
    for (from, to) in moved {
        let _ = fs::rename(to, from);
    }
}

fn set_aside(folders: &Folders) -> io::Result<()> {
    let clearing = folders.clearing();
    if clearing.exists() {
        fs::remove_dir_all(&clearing)?;
    }
    fs::create_dir_all(&clearing)?;
    let mut moved = Vec::new();
    for (index, dir) in folders.downloaded().into_iter().filter(|dir| dir.exists()).enumerate() {
        let to = clearing.join(index.to_string());
        fs::rename(&dir, &to).inspect_err(|_| put_back(&moved))?;
        moved.push((dir, to));
    }
    Ok(())
}

pub fn finish_clearing(folders: &Folders) {
    let _ = fs::remove_dir_all(folders.clearing());
}

fn clear(folders: &Folders) -> io::Result<()> {
    set_aside(folders)?;
    finish_clearing(folders);
    Ok(())
}

#[tauri::command]
pub async fn get_cache_size(app: AppHandle) -> u64 {
    let Some(folders) = Folders::of(&app) else { return 0 };
    let counting = spawn_blocking(move || folders.downloaded().iter().map(|dir| size_of(dir)).sum());
    counting.await.unwrap_or_default()
}

#[tauri::command]
pub async fn clear_cache(app: AppHandle, activities: State<'_, Activities>) -> Result<(), ApiError> {
    let folders = Folders::of(&app).ok_or_else(|| ApiError::local("not-cleared"))?;
    let Ok(_turn) = activities.installing.try_lock() else { return Err(ApiError::local("game-running")) };
    if activities.is_any_busy() {
        return Err(ApiError::local("game-running"));
    }
    let cleared = spawn_blocking(move || clear(&folders)).await;
    cleared.ok().and_then(Result::ok).ok_or_else(|| ApiError::local("not-cleared"))
}

#[cfg(test)]
mod tests {
    use super::*;
    use uuid::Uuid;

    fn folders_with_files() -> (PathBuf, Folders) {
        let root = std::env::temp_dir().join(format!("pufferly-{}", Uuid::new_v4()));
        let folders = Folders::in_dir(root.clone());
        for (dir, size) in [(folders.version("1.21.4"), 3), (folders.libraries().join("org"), 5), (folders.instance(Uuid::nil()).join("saves"), 7)] {
            fs::create_dir_all(&dir).unwrap();
            fs::write(dir.join("file"), vec![0; size]).unwrap();
        }
        (root, folders)
    }

    #[test]
    fn clears_only_what_can_be_downloaded_again() {
        let (root, folders) = folders_with_files();
        assert_eq!(folders.downloaded().iter().map(|dir| size_of(dir)).sum::<u64>(), 8);
        clear(&folders).unwrap();
        clear(&folders).unwrap();
        assert!(folders.instance(Uuid::nil()).join("saves").join("file").exists());
        assert!(folders.downloaded().iter().all(|dir| !dir.exists()) && !folders.clearing().exists());
        fs::remove_dir_all(root).unwrap();
    }

    #[cfg(windows)]
    #[test]
    fn keeps_every_file_when_one_of_them_is_in_use() {
        use std::os::windows::fs::OpenOptionsExt;

        let (root, folders) = folders_with_files();
        let used = folders.libraries().join("org").join("file");
        let file = fs::OpenOptions::new().read(true).share_mode(1).open(&used).unwrap();
        assert!(clear(&folders).is_err());
        assert!(used.exists() && folders.version("1.21.4").join("file").exists());
        drop(file);
        fs::remove_dir_all(root).unwrap();
    }
}