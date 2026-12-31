use super::product;
use serde::Serialize;
use std::fs;
use std::os::windows::ffi::OsStrExt;
use std::path::{Path, PathBuf};
use tauri::{AppHandle, Manager};
use tauri_plugin_dialog::DialogExt;
use uuid::Uuid;
use windows::Win32::Storage::FileSystem::GetDiskFreeSpaceExW;
use windows::core::PCWSTR;

#[derive(Serialize)]
#[serde(rename_all = "kebab-case")]
enum Problem {
    NoSpace,
    NoAccess
}

#[derive(Serialize)]
pub struct FolderState {
    free: Option<u64>,
    problem: Option<Problem>
}

fn free_space(folder: &Path) -> Option<u64> {
    let path = folder.as_os_str().encode_wide().chain([0]).collect::<Vec<_>>();
    let mut free = 0;
    unsafe { GetDiskFreeSpaceExW(PCWSTR(path.as_ptr()), Some(&mut free), None, None) }.ok()?;
    Some(free)
}

fn can_write(folder: &Path) -> bool {
    let probe = folder.join(format!(".pufferly-{}", Uuid::new_v4()));
    fs::write(&probe, []).and_then(|()| fs::remove_file(&probe)).is_ok()
}

fn state_of(folder: &Path, needed: u64) -> FolderState {
    let nearest = folder.ancestors().find(|dir| dir.is_dir()).filter(|_| folder.is_absolute());
    let free = nearest.and_then(free_space);
    let problem = if !nearest.is_some_and(can_write) {
        Some(Problem::NoAccess)
    } else if free.is_some_and(|free| free < needed) {
        Some(Problem::NoSpace)
    } else {
        None
    };
    FolderState { free, problem }
}

fn own_folder(chosen: PathBuf, name: &str) -> PathBuf {
    let is_own = chosen.file_name().is_some_and(|last| last.eq_ignore_ascii_case(name));
    if is_own { chosen } else { chosen.join(name) }
}

pub fn usual(app: &AppHandle) -> PathBuf {
    app.path().local_data_dir().unwrap_or_default().join(product::name(app.config()))
}

#[tauri::command]
pub async fn check_setup_folder(folder: PathBuf, needed: u64) -> FolderState {
    state_of(&folder, needed)
}

#[tauri::command]
pub async fn choose_setup_folder(app: AppHandle, folder: PathBuf) -> Option<PathBuf> {
    let mut dialog = app.dialog().file();
    if let Some(start) = folder.ancestors().find(|dir| dir.is_dir()) {
        dialog = dialog.set_directory(start);
    }
    if let Some(window) = app.get_webview_window(super::WINDOW) {
        dialog = dialog.set_parent(&window);
    }
    let chosen = dialog.blocking_pick_folder()?.into_path().ok()?;
    Some(own_folder(chosen, &product::name(app.config())))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn keeps_the_launcher_in_its_own_folder() {
        assert_eq!(own_folder(r"D:\Games".into(), "Pufferly"), PathBuf::from(r"D:\Games\Pufferly"));
        assert_eq!(own_folder(r"D:\pufferly".into(), "Pufferly"), PathBuf::from(r"D:\pufferly"));
        assert_eq!(own_folder(r"D:\".into(), "Pufferly"), PathBuf::from(r"D:\Pufferly"));
    }

    #[test]
    fn says_what_is_wrong_with_the_folder() {
        let folder = std::env::temp_dir().join("pufferly-setup-new").join("Pufferly");
        assert!(state_of(&folder, 1).problem.is_none());
        assert!(matches!(state_of(&folder, u64::MAX).problem, Some(Problem::NoSpace)));
        assert!(matches!(state_of(Path::new("Pufferly"), 1).problem, Some(Problem::NoAccess)));
    }
}