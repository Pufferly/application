use super::product;
use serde::Serialize;
use std::io;
use std::os::windows::process::CommandExt;
use std::path::Path;
use std::process::{Command, ExitStatus};
use std::sync::atomic::{AtomicBool, Ordering};
use std::fs;
use tauri::{AppHandle, Emitter, Manager};

const PROGRESS_EVENT: &str = "setup:progress";

#[derive(Default)]
pub struct Busy(AtomicBool);

impl Busy {
    pub fn is_on(&self) -> bool {
        self.0.load(Ordering::Relaxed)
    }
}

#[derive(Clone, Copy, Serialize)]
#[serde(rename_all = "kebab-case")]
pub enum Step {
    Files,
    Shortcuts,
    Check
}

#[derive(Clone, Serialize)]
struct Progress {
    step: Step,
    percent: u64
}

#[derive(Clone, Copy, Serialize)]
#[serde(rename_all = "kebab-case")]
pub enum Reason {
    NotUnpacked,
    NotInstalled,
    NotRemoved,
    DataInUse
}

#[derive(Serialize)]
pub struct Failure {
    code: Reason,
    details: String
}

impl Reason {
    pub fn because(self, details: impl ToString) -> Failure {
        Failure { code: self, details: details.to_string() }
    }
}

pub fn show(app: &AppHandle, step: Step, percent: u64) {
    let _ = app.emit(PROGRESS_EVENT, Progress { step, percent });
}

pub async fn run(app: &AppHandle, work: impl FnOnce(&AppHandle) -> Result<(), Failure> + Send + 'static, reason: Reason) -> Result<(), Failure> {
    let handle = app.clone();
    if app.state::<Busy>().0.swap(true, Ordering::Relaxed) {
        return Err(reason.because("already working"));
    }
    let done = tauri::async_runtime::spawn_blocking(move || work(&handle)).await;
    app.state::<Busy>().0.store(false, Ordering::Relaxed);
    done.unwrap_or_else(|error| Err(reason.because(error)))
}

pub fn remove_launcher(app: &AppHandle, folder: &Path, flags: &str) -> io::Result<ExitStatus> {
    let uninstaller = folder.join(product::UNINSTALLER);
    let status = Command::new(&uninstaller).raw_arg(format!("/S {flags} _?={}", folder.display())).status()?;
    if !product::launcher_in(app.config(), folder).exists() {
        let _ = fs::remove_file(uninstaller);
        let _ = fs::remove_dir(folder);
    }
    Ok(status)
}