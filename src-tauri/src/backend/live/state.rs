use crate::backend::ConnectionError;
use serde::Serialize;
use serde_json::{Map, Value};
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::{Mutex, PoisonError};
use std::time::Duration;
use tokio::sync::Notify;

#[derive(Clone, Copy, Debug, Default, PartialEq, Serialize)]
#[serde(rename_all = "kebab-case")]
pub enum LiveStatus {
    #[default]
    Connecting,
    Online,
    NoConnection,
    ServerUnavailable
}

impl LiveStatus {
    pub fn is_offline(self) -> bool {
        matches!(self, Self::NoConnection | Self::ServerUnavailable)
    }
}

impl From<ConnectionError> for LiveStatus {
    fn from(error: ConnectionError) -> Self {
        match error {
            ConnectionError::NoConnection => Self::NoConnection,
            ConnectionError::ServerUnavailable => Self::ServerUnavailable
        }
    }
}

#[derive(Clone, Default, PartialEq, Serialize)]
pub struct LiveState {
    pub status: LiveStatus,
    pub topics: Map<String, Value>
}

#[derive(Default)]
pub struct Live {
    state: Mutex<LiveState>,
    spread: AtomicU64,
    wake: Notify
}

impl Live {
    pub fn state(&self) -> LiveState {
        self.state.lock().unwrap_or_else(PoisonError::into_inner).clone()
    }

    pub fn wake(&self) {
        self.wake.notify_one();
    }

    pub(super) async fn woken(&self) {
        self.wake.notified().await;
    }

    pub(super) fn spread(&self) -> Duration {
        Duration::from_secs(self.spread.load(Ordering::Relaxed))
    }

    pub(super) fn set_spread(&self, seconds: u64) {
        self.spread.store(seconds, Ordering::Relaxed);
    }

    pub(super) fn change(&self, change: impl FnOnce(&mut LiveState)) -> Option<LiveState> {
        let mut state = self.state.lock().unwrap_or_else(PoisonError::into_inner);
        let before = state.clone();
        change(&mut state);
        (*state != before).then(|| state.clone())
    }
}