use super::folder;
use super::package;
use super::product;
use super::work::{self, Failure, Reason, Step};
use serde::Deserialize;
use std::fs;
use std::io;
use std::os::windows::process::CommandExt;
use std::path::{Path, PathBuf};
use std::process::{Command, ExitStatus};
use std::thread;
use std::time::Duration;
use tauri::AppHandle;
use uuid::Uuid;

const WATCH_PAUSE: Duration = Duration::from_millis(80);
const STEP_PAUSE: Duration = Duration::from_millis(350);
const UNPACKED_PERCENT: u64 = 20;
const COPIED_PERCENT: u64 = 85;

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Places {
    desktop: bool,
    start_menu: bool,
    autostart: bool
}

fn is_same(first: &Path, second: &Path) -> bool {
    let plain = |path: &Path| path.to_string_lossy().trim_end_matches('\\').to_lowercase();
    plain(first) == plain(second)
}

fn run_package(app: &AppHandle, package: &Path, folder: &Path, is_update: bool) -> io::Result<ExitStatus> {
    let flags = if is_update { "/S /UPDATE" } else { "/S" };
    let mut child = Command::new(package).raw_arg(format!("{flags} /D={}", folder.display())).spawn()?;
    let launcher = product::launcher_in(app.config(), folder);
    let full = package::launcher_size().max(1);
    loop {
        if let Some(status) = child.try_wait()? {
            return Ok(status);
        }
        let copied = fs::metadata(&launcher).map_or(0, |file| file.len()).min(full);
        work::show(app, Step::Files, UNPACKED_PERCENT + (COPIED_PERCENT - UNPACKED_PERCENT) * copied / full);
        thread::sleep(WATCH_PAUSE);
    }
}

fn remove_shortcuts(app: &AppHandle, keep: [bool; 2]) {
    for (shortcut, _) in product::shortcuts(app).into_iter().flatten().zip(keep).filter(|(_, is_kept)| !is_kept) {
        let _ = fs::remove_file(shortcut);
    }
}

fn install(app: &AppHandle, folder: &Path, places: Option<Places>, package: &Path) -> Result<(), Failure> {
    work::show(app, Step::Files, 0);
    package::unpack(package).map_err(|error| Reason::NotUnpacked.because(error))?;
    work::show(app, Step::Files, UNPACKED_PERCENT);
    if let Some(old) = product::installed(app.config()).filter(|old| !is_same(&old.folder, folder)) {
        work::remove_launcher(app, &old.folder, "").map_err(|error| Reason::NotRemoved.because(error))?;
    }
    let status = run_package(app, package, folder, places.is_none()).map_err(|error| Reason::NotInstalled.because(error))?;
    if !status.success() {
        return Err(Reason::NotInstalled.because(status));
    }
    work::show(app, Step::Shortcuts, 90);
    if let Some(Places { desktop, start_menu, autostart }) = places {
        remove_shortcuts(app, [desktop, start_menu]);
        if autostart {
            let _ = product::start_with_system(app.config(), folder);
        }
    }
    thread::sleep(STEP_PAUSE);
    work::show(app, Step::Check, 96);
    let installed = product::installed(app.config()).filter(|installed| is_same(&installed.folder, folder));
    if installed.and_then(|installed| installed.version).as_ref() != Some(&app.package_info().version) {
        return Err(Reason::NotInstalled.because("the launcher is missing after the installation"));
    }
    thread::sleep(STEP_PAUSE);
    work::show(app, Step::Check, 100);
    Ok(())
}

#[tauri::command]
pub async fn install_launcher(app: AppHandle, folder: PathBuf, places: Option<Places>) -> Result<(), Failure> {
    let work = move |app: &AppHandle| {
        let draft = std::env::temp_dir().join(format!("pufferly-setup-{}", Uuid::new_v4()));
        fs::create_dir_all(&draft).map_err(|error| Reason::NotUnpacked.because(error))?;
        let result = install(app, &folder, places, &draft.join("package.exe"));
        let _ = fs::remove_dir_all(draft);
        result
    };
    work::run(&app, work, Reason::NotInstalled).await
}

#[tauri::command]
pub fn open_installed(app: AppHandle) {
    let folder = product::installed(app.config()).map_or_else(|| folder::usual(&app), |installed| installed.folder);
    let _ = Command::new(product::launcher_in(app.config(), &folder)).current_dir(folder).spawn();
    app.exit(0);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn knows_the_same_folder() {
        assert!(is_same(Path::new(r"C:\Games\Pufferly\"), Path::new(r"c:\games\pufferly")));
        assert!(!is_same(Path::new(r"C:\Games\Pufferly"), Path::new(r"D:\Games\Pufferly")));
    }
}