use super::sessions::{self, GameSession};
use crate::application::ui::windows;
use crate::instances::{self, Instance};
use std::convert::Infallible;
use std::sync::{Mutex, MutexGuard, PoisonError};
use std::time::{Duration, Instant};
use tauri::{AppHandle, Emitter};
use tokio::sync::Notify;
use tokio::time::sleep;
use uuid::Uuid;

const INSTANCE_EVENT: &str = "instances:changed";
const STEP: Duration = Duration::from_secs(60);
const STEPS_BETWEEN_SENDS: u32 = 10;

struct Progress {
    session: GameSession,
    counted_at: Instant
}

pub struct Playtime<'a> {
    app: &'a AppHandle,
    player: &'a str,
    id: Uuid,
    opened: Notify,
    progress: Mutex<Option<Progress>>
}

fn rest_of(counted_at: Instant, now: Instant) -> u64 {
    now.duration_since(counted_at).min(STEP).as_secs()
}

impl<'a> Playtime<'a> {
    pub fn of(app: &'a AppHandle, player: &'a str, id: Uuid) -> Self {
        Self { app, player, id, opened: Notify::new(), progress: Mutex::new(None) }
    }

    fn progress(&self) -> MutexGuard<'_, Option<Progress>> {
        self.progress.lock().unwrap_or_else(PoisonError::into_inner)
    }

    fn save(&self, session: GameSession, change: impl FnOnce(&mut Instance)) {
        if let Some(instance) = instances::change(self.app, self.player, self.id, change) {
            let _ = self.app.emit_to(windows::MAIN, INSTANCE_EVENT, instance);
        }
        sessions::keep(self.app, self.player, session);
    }

    pub fn open(&self) {
        let now = instances::now();
        let session = GameSession::start(now);
        *self.progress() = Some(Progress { session: session.clone(), counted_at: Instant::now() });
        self.save(session, |instance| instance.open(now));
        sessions::send_soon(self.app);
        self.opened.notify_one();
    }

    fn add(&self, seconds: u64) {
        let session = self.progress().as_mut().map(|progress| {
            progress.counted_at = Instant::now();
            progress.session.seconds += seconds;
            progress.session.clone()
        });
        if let Some(session) = session {
            self.save(session, |instance| instance.add_played(seconds));
        }
    }

    pub async fn count(&self) -> Infallible {
        self.opened.notified().await;
        loop {
            for _ in 0..STEPS_BETWEEN_SENDS {
                sleep(STEP).await;
                self.add(STEP.as_secs());
            }
            sessions::send_soon(self.app);
        }
    }

    pub fn finish(&self) {
        let Some(counted_at) = self.progress().as_ref().map(|progress| progress.counted_at) else { return };
        self.add(rest_of(counted_at, Instant::now()));
        sessions::send_soon(self.app);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn counts_the_last_minute_but_not_the_sleep_of_the_computer() {
        let start = Instant::now();
        assert_eq!(rest_of(start, start), 0);
        assert_eq!(rest_of(start, start + Duration::from_secs(42)), 42);
        assert_eq!(rest_of(start, start + Duration::from_secs(8 * 3600)), 60);
    }
}