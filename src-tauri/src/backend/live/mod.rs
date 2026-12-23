mod pause;
mod session;
mod state;

pub use state::{Live, LiveState, LiveStatus};

use super::ConnectionError;
use crate::application::ui::windows;
use pause::pause;
use std::time::{Duration, Instant, SystemTime};
use tauri::{AppHandle, Emitter, Manager, State};
use tokio::time::{sleep, timeout};

const STATE_EVENT: &str = "live:state";
const STEADY_TIME: Duration = Duration::from_secs(10);
const SHORTEST_PAUSE: Duration = Duration::from_millis(500);
const SLEEP_CHECK: Duration = Duration::from_secs(5);
const SLEEP_SIGN: Duration = Duration::from_secs(20);

fn change(app: &AppHandle, change: impl FnOnce(&mut LiveState)) {
    if let Some(state) = app.state::<Live>().change(change) {
        let _ = app.emit_to(windows::MAIN, STATE_EVENT, state);
    }
}

fn status_of(check: Result<(), ConnectionError>) -> LiveStatus {
    check.map_or_else(LiveStatus::from, |()| LiveStatus::Online)
}

async fn keep_connected(app: AppHandle) {
    let mut attempt = 0;
    loop {
        let started = Instant::now();
        let was_ready = session::run(&app).await;
        attempt = if was_ready && started.elapsed() >= STEADY_TIME { 0 } else { attempt + 1 };
        if !was_ready {
            let status = status_of(super::check().await);
            change(&app, |state| state.status = status);
        }
        sleep(SHORTEST_PAUSE).await;
        let live = app.state::<Live>();
        if timeout(pause(attempt, live.spread(), fastrand::f64()), live.woken()).await.is_ok() {
            attempt = 0;
        }
    }
}

async fn watch_sleep(app: AppHandle) {
    loop {
        let before = SystemTime::now();
        sleep(SLEEP_CHECK).await;
        if before.elapsed().is_ok_and(|passed| passed >= SLEEP_SIGN) {
            app.state::<Live>().wake();
        }
    }
}

pub fn start(app: &AppHandle, status: LiveStatus) {
    change(app, |state| state.status = status);
    tauri::async_runtime::spawn(keep_connected(app.clone()));
    tauri::async_runtime::spawn(watch_sleep(app.clone()));
}

#[tauri::command]
pub fn get_live_state(live: State<Live>) -> LiveState {
    live.state()
}