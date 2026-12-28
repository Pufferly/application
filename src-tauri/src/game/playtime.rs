use crate::application::ui::windows;
use crate::instances::{self, Instance};
use std::convert::Infallible;
use std::sync::{Mutex, PoisonError};
use std::time::{Duration, Instant};
use tauri::{AppHandle, Emitter};
use tokio::sync::Notify;
use tokio::time::sleep;
use uuid::Uuid;

const INSTANCE_EVENT: &str = "instances:changed";
const STEP: Duration = Duration::from_secs(60);

pub struct Playtime<'a> {
    app: &'a AppHandle,
    player: &'a str,
    id: Uuid,
    opened: Notify,
    counted_at: Mutex<Option<Instant>>
}

fn rest_of(counted_at: Option<Instant>, now: Instant) -> u64 {
    counted_at.map_or(0, |counted_at| now.duration_since(counted_at).min(STEP).as_secs())
}

impl<'a> Playtime<'a> {
    pub fn of(app: &'a AppHandle, player: &'a str, id: Uuid) -> Self {
        Self { app, player, id, opened: Notify::new(), counted_at: Mutex::new(None) }
    }

    fn save(&self, change: impl FnOnce(&mut Instance)) {
        if let Some(instance) = instances::change(self.app, self.player, self.id, change) {
            let _ = self.app.emit_to(windows::MAIN, INSTANCE_EVENT, instance);
        }
    }

    fn mark(&self, next: Option<Instant>) -> Option<Instant> {
        std::mem::replace(&mut self.counted_at.lock().unwrap_or_else(PoisonError::into_inner), next)
    }

    pub fn open(&self) {
        self.mark(Some(Instant::now()));
        self.save(|instance| instance.open(instances::now()));
        self.opened.notify_one();
    }

    pub async fn count(&self) -> Infallible {
        self.opened.notified().await;
        loop {
            sleep(STEP).await;
            self.mark(Some(Instant::now()));
            self.save(|instance| instance.add_played(STEP.as_secs()));
        }
    }

    pub fn finish(&self) {
        let seconds = rest_of(self.mark(None), Instant::now());
        if seconds > 0 {
            self.save(|instance| instance.add_played(seconds));
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn counts_the_last_minute_but_not_the_sleep_of_the_computer() {
        let start = Instant::now();
        assert_eq!(rest_of(None, start), 0);
        assert_eq!(rest_of(Some(start), start + Duration::from_secs(42)), 42);
        assert_eq!(rest_of(Some(start), start + Duration::from_secs(8 * 3600)), 60);
    }
}