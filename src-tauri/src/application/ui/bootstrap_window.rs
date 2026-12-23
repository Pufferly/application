use super::windows;
use crate::application::updates::{self, FoundUpdate};
use crate::backend::account;
use crate::backend::live::{self, LiveStatus};
use crate::backend::{self, ConnectionError};
use serde::Serialize;
use std::sync::{Mutex, MutexGuard, PoisonError};
use std::time::Duration;
use tauri::{AppHandle, Emitter, Manager, State};
use tokio::time::sleep;

const STATE_EVENT: &str = "bootstrap:state";
const RETRY_PAUSE: Duration = Duration::from_millis(600);
const FINISH_PAUSE: Duration = Duration::from_millis(400);

#[derive(Clone, Copy, Default, Serialize)]
#[serde(rename_all = "kebab-case")]
enum Stage {
    #[default]
    Starting,
    ServerConnecting,
    UpdatesChecking,
    UpdatesDownloading,
    UpdatesInstalling,
    Opening
}

impl Stage {
    fn progress(self) -> u8 {
        match self {
            Self::Starting | Self::UpdatesDownloading => 0,
            Self::ServerConnecting => 60,
            Self::UpdatesChecking => 85,
            Self::UpdatesInstalling | Self::Opening => 100
        }
    }
}

#[derive(Clone, Copy, Serialize)]
#[serde(rename_all = "kebab-case")]
enum BootstrapError {
    NoConnection,
    ServerUnavailable,
    UpdateFailed
}

impl From<ConnectionError> for BootstrapError {
    fn from(error: ConnectionError) -> Self {
        match error {
            ConnectionError::NoConnection => Self::NoConnection,
            ConnectionError::ServerUnavailable => Self::ServerUnavailable
        }
    }
}

impl From<BootstrapError> for LiveStatus {
    fn from(error: BootstrapError) -> Self {
        match error {
            BootstrapError::NoConnection => Self::NoConnection,
            BootstrapError::ServerUnavailable => Self::ServerUnavailable,
            BootstrapError::UpdateFailed => Self::Connecting
        }
    }
}

#[derive(Clone, Copy, Serialize)]
struct Download {
    done: u64,
    total: u64
}

impl Download {
    fn progress(self) -> u8 {
        (self.done.min(self.total) * 100 / self.total.max(1)) as u8
    }
}

#[derive(Clone, Default, Serialize)]
pub struct BootstrapState {
    stage: Stage,
    progress: u8,
    download: Option<Download>,
    error: Option<BootstrapError>
}

#[derive(Default)]
pub struct Bootstrap(Mutex<BootstrapState>);

impl Bootstrap {
    fn state(&self) -> MutexGuard<'_, BootstrapState> {
        self.0.lock().unwrap_or_else(PoisonError::into_inner)
    }

    fn take_error(&self) -> Option<BootstrapError> {
        self.state().error.take()
    }
}

fn show(app: &AppHandle, state: BootstrapState) {
    *app.state::<Bootstrap>().state() = state.clone();
    let _ = app.emit_to(windows::BOOTSTRAP, STATE_EVENT, state);
}

fn enter(app: &AppHandle, stage: Stage) {
    show(app, BootstrapState { stage, progress: stage.progress(), ..Default::default() });
}

fn fail(app: &AppHandle, stage: Stage, error: BootstrapError) {
    show(app, BootstrapState { stage, progress: stage.progress(), error: Some(error), ..Default::default() });
}

async fn open(app: &AppHandle, status: LiveStatus) {
    live::start(app, status);
    enter(app, Stage::Opening);
    tokio::join!(account::restore(app), sleep(FINISH_PAUSE));
    windows::show(app, windows::MAIN);
    if let Some(bootstrap) = app.get_webview_window(windows::BOOTSTRAP) {
        let _ = bootstrap.destroy();
    }
}

async fn install(app: &AppHandle, found: &FoundUpdate) -> tauri_plugin_updater::Result<()> {
    enter(app, Stage::UpdatesDownloading);
    let mut shown = 0;
    let package = found
        .download(|done, total| {
            let Some(total) = total else { return };
            let download = Download { done, total };
            let progress = download.progress();
            if progress > shown {
                shown = progress;
                let stage = Stage::UpdatesDownloading;
                show(app, BootstrapState { stage, progress, download: Some(download), error: None });
            }
        })
        .await?;
    enter(app, Stage::UpdatesInstalling);
    sleep(FINISH_PAUSE).await;
    found.install(&package)?;
    app.restart()
}

async fn run(app: AppHandle, pause: Duration) {
    enter(&app, Stage::ServerConnecting);
    sleep(pause).await;
    if let Err(error) = backend::check().await {
        return fail(&app, Stage::ServerConnecting, error.into());
    }
    enter(&app, Stage::UpdatesChecking);
    if let Ok(Some(found)) = updates::find(&app).await
        && install(&app, &found).await.is_err()
        && found.is_required
    {
        return fail(&app, Stage::UpdatesDownloading, BootstrapError::UpdateFailed);
    }
    open(&app, LiveStatus::Connecting).await;
}

pub fn start(app: &AppHandle) {
    tauri::async_runtime::spawn(run(app.clone(), Duration::ZERO));
}

#[tauri::command]
pub fn get_bootstrap_state(bootstrap: State<Bootstrap>) -> BootstrapState {
    bootstrap.state().clone()
}

#[tauri::command]
pub async fn retry_bootstrap(app: AppHandle) {
    if app.state::<Bootstrap>().take_error().is_some() {
        run(app, RETRY_PAUSE).await;
    }
}

#[tauri::command]
pub async fn open_offline(app: AppHandle) {
    if let Some(error) = app.state::<Bootstrap>().take_error() {
        open(&app, error.into()).await;
    }
}