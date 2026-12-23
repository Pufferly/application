use super::windows;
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
    Opening
}

impl Stage {
    fn progress(self) -> u8 {
        match self {
            Self::Starting => 0,
            Self::ServerConnecting => 60,
            Self::Opening => 100
        }
    }
}

#[derive(Clone, Default, Serialize)]
pub struct BootstrapState {
    stage: Stage,
    progress: u8,
    error: Option<ConnectionError>
}

#[derive(Default)]
pub struct Bootstrap(Mutex<BootstrapState>);

impl Bootstrap {
    fn state(&self) -> MutexGuard<'_, BootstrapState> {
        self.0.lock().unwrap_or_else(PoisonError::into_inner)
    }

    fn take_error(&self) -> bool {
        self.state().error.take().is_some()
    }
}

fn enter(app: &AppHandle, stage: Stage, error: Option<ConnectionError>) {
    let state = BootstrapState { stage, progress: stage.progress(), error };
    *app.state::<Bootstrap>().state() = state.clone();
    let _ = app.emit_to(windows::BOOTSTRAP, STATE_EVENT, state);
}

async fn open(app: &AppHandle) {
    enter(app, Stage::Opening, None);
    sleep(FINISH_PAUSE).await;
    windows::show(app, windows::MAIN);
    if let Some(bootstrap) = app.get_webview_window(windows::BOOTSTRAP) {
        let _ = bootstrap.destroy();
    }
}

async fn run(app: AppHandle, pause: Duration) {
    enter(&app, Stage::ServerConnecting, None);
    sleep(pause).await;
    match backend::check().await {
        Ok(()) => open(&app).await,
        Err(error) => enter(&app, Stage::ServerConnecting, Some(error))
    }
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
    if app.state::<Bootstrap>().take_error() {
        run(app, RETRY_PAUSE).await;
    }
}

#[tauri::command]
pub async fn open_offline(app: AppHandle) {
    if app.state::<Bootstrap>().take_error() {
        open(&app).await;
    }
}