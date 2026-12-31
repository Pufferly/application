use super::product;
use super::work::{self, Failure, Reason, Step};
use crate::application::storage::player::token::{self, Secret};
use std::ffi::OsString;
use std::fs::{self, OpenOptions};
use std::path::{Path, PathBuf};
use std::process::Command;
use std::thread;
use std::time::Duration;
use tauri::{AppHandle, Config, Manager, State};
use tauri_plugin_opener::OpenerExt;

pub const FLAG: &str = "--uninstall";
const SHARING_VIOLATION: i32 = 32;
const CLOSING_TRIES: u8 = 10;
const CLOSING_PAUSE: Duration = Duration::from_millis(200);

pub struct Target(pub PathBuf);

pub fn asked() -> Option<Option<PathBuf>> {
    let mut args = std::env::args_os().skip(1);
    (args.next()? == FLAG).then(|| args.next().map(PathBuf::from))
}

pub fn move_aside(config: &Config) -> Option<()> {
    let launcher = std::env::current_exe().ok()?;
    let folder = launcher.parent()?;
    let aside = std::env::temp_dir().join(format!("{}-uninstall", product::binary(config)));
    let copy = aside.join(format!("{}-uninstall.exe", product::binary(config)));
    fs::create_dir_all(&aside).ok()?;
    fs::copy(&launcher, &copy).ok()?;
    Command::new(copy).args([OsString::from(FLAG), folder.into()]).current_dir(aside).spawn().ok()?;
    Some(())
}

pub fn run_plain(folder: &Path) {
    let _ = Command::new(folder.join(product::UNINSTALLER)).spawn();
}

fn is_open(launcher: &Path) -> bool {
    let opened = OpenOptions::new().write(true).open(launcher);
    opened.is_err_and(|error| error.raw_os_error() == Some(SHARING_VIOLATION))
}

fn data_folders(app: &AppHandle) -> [Option<PathBuf>; 2] {
    [app.path().app_data_dir().ok(), app.path().app_local_data_dir().ok()]
}

fn size_of(folder: &Path) -> u64 {
    let Ok(entries) = fs::read_dir(folder) else { return 0 };
    entries
        .flatten()
        .map(|entry| match entry.file_type() {
            Ok(kind) if kind.is_dir() => size_of(&entry.path()),
            Ok(kind) if kind.is_file() => entry.metadata().map_or(0, |file| file.len()),
            _ => 0
        })
        .sum()
}

fn remove_data(app: &AppHandle) -> Result<(), Failure> {
    for folder in data_folders(app).into_iter().flatten().filter(|folder| folder.exists()) {
        fs::remove_dir_all(folder).map_err(|error| Reason::DataInUse.because(error))?;
    }
    Ok(())
}

fn uninstall(app: &AppHandle, folder: &Path, is_wiping: bool) -> Result<(), Failure> {
    let launcher = product::launcher_in(app.config(), folder);
    work::show(app, Step::Files, 10);
    if launcher.exists() {
        let flags = if is_wiping { "/DELETEAPPDATA" } else { "" };
        let status = work::remove_launcher(app, folder, flags).map_err(|error| Reason::NotRemoved.because(error))?;
        if launcher.exists() {
            return Err(Reason::NotRemoved.because(status));
        }
    }
    work::show(app, Step::Files, 60);
    if is_wiping {
        remove_data(app)?;
    }
    work::show(app, Step::Check, 100);
    Ok(())
}

#[tauri::command]
pub async fn is_launcher_open(app: AppHandle, target: State<'_, Target>) -> Result<bool, ()> {
    let launcher = product::launcher_in(app.config(), &target.0);
    for _ in 0..CLOSING_TRIES {
        if !is_open(&launcher) {
            return Ok(false);
        }
        thread::sleep(CLOSING_PAUSE);
    }
    Ok(true)
}

#[tauri::command]
pub async fn get_data_size(app: AppHandle) -> u64 {
    data_folders(&app).into_iter().flatten().map(|folder| size_of(&folder)).sum()
}

#[tauri::command]
pub async fn uninstall_launcher(app: AppHandle, target: State<'_, Target>, is_wiping: bool) -> Result<(), Failure> {
    let folder = target.0.clone();
    work::run(&app, move |app| uninstall(app, &folder, is_wiping), Reason::NotRemoved).await?;
    if is_wiping {
        token::remove(&app, Secret::Account).await;
        token::remove(&app, Secret::Microsoft).await;
    }
    Ok(())
}

#[tauri::command]
pub fn open_data_folder(app: AppHandle) {
    if let Ok(folder) = app.path().app_data_dir() {
        let _ = app.opener().open_path(folder.to_string_lossy(), None::<&str>);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn sees_that_the_launcher_is_open() {
        assert!(is_open(&std::env::current_exe().unwrap()));
        assert!(!is_open(Path::new(r"C:\missing\pufferly.exe")));
    }

    #[test]
    fn counts_every_file() {
        let dir = std::env::temp_dir().join(format!("pufferly-{}", uuid::Uuid::new_v4()));
        fs::create_dir_all(dir.join("worlds")).unwrap();
        fs::write(dir.join("a"), [0; 10]).unwrap();
        fs::write(dir.join("worlds").join("b"), [0; 5]).unwrap();
        assert_eq!(size_of(&dir), 15);
        fs::remove_dir_all(dir).unwrap();
    }
}