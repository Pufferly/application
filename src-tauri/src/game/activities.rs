use super::failure::Failure;
use crate::application::discord;
use crate::application::ui::windows;
use crate::instances::Instance;
use crate::minecraft::loaders::Loader;
use serde::Serialize;
use std::collections::HashMap;
use std::mem::discriminant;
use std::sync::{Arc, Mutex, MutexGuard, PoisonError};
use std::time::SystemTime;
use tauri::{AppHandle, Emitter, Manager};
use tokio::sync::{Mutex as AsyncMutex, Notify};
use uuid::Uuid;

const ACTIVITIES_EVENT: &str = "game:activities";

#[derive(Clone, Copy, Debug, PartialEq, Serialize)]
#[serde(tag = "kind", rename_all = "kebab-case")]
pub enum Activity {
    Preparing,
    Downloading { done: u64, total: u64 },
    Installing,
    Launching,
    Running,
    Stopping,
    Failed { code: Failure }
}

impl Activity {
    fn is_game(self) -> bool {
        matches!(self, Self::Launching | Self::Running | Self::Stopping)
    }
}

#[derive(Clone, Debug, PartialEq)]
pub struct Game {
    pub name: String,
    pub loader: Loader,
    pub version: String
}

impl Game {
    pub fn of(instance: &Instance) -> Self {
        Self { name: instance.name.clone(), loader: instance.loader, version: instance.minecraft_version.clone() }
    }
}

struct Entry {
    game: Game,
    activity: Activity,
    launched_at: Option<SystemTime>,
    stop: Arc<Notify>
}

#[derive(Default)]
pub struct Activities {
    entries: Mutex<HashMap<Uuid, Entry>>,
    pub installing: AsyncMutex<()>
}

impl Activities {
    fn entries(&self) -> MutexGuard<'_, HashMap<Uuid, Entry>> {
        self.entries.lock().unwrap_or_else(PoisonError::into_inner)
    }

    pub fn list(&self) -> HashMap<Uuid, Activity> {
        self.entries().iter().map(|(id, entry)| (*id, entry.activity)).collect()
    }

    pub fn is_busy(&self, id: Uuid) -> bool {
        self.entries().get(&id).is_some_and(|entry| !matches!(entry.activity, Activity::Failed { .. }))
    }

    pub fn is_any_busy(&self) -> bool {
        self.entries().values().any(|entry| !matches!(entry.activity, Activity::Failed { .. }))
    }

    pub fn has_games(&self) -> bool {
        self.entries().values().any(|entry| entry.activity.is_game())
    }

    pub fn playing(&self) -> Option<(Game, SystemTime)> {
        let entries = self.entries();
        let games = entries.values().filter(|entry| entry.activity.is_game());
        games.filter_map(|entry| Some((entry.game.clone(), entry.launched_at?))).max_by_key(|(_, launched_at)| *launched_at)
    }

    pub fn downloading(&self) -> Option<Game> {
        let entries = self.entries();
        let is_downloading = |entry: &&Entry| matches!(entry.activity, Activity::Downloading { .. } | Activity::Installing);
        entries.values().find(is_downloading).map(|entry| entry.game.clone())
    }

    pub fn begin(&self, id: Uuid, game: Game) -> Option<Arc<Notify>> {
        let mut entries = self.entries();
        if entries.get(&id).is_some_and(|entry| !matches!(entry.activity, Activity::Failed { .. })) {
            return None;
        }
        let stop = Arc::new(Notify::new());
        entries.insert(id, Entry { game, activity: Activity::Preparing, launched_at: None, stop: stop.clone() });
        Some(stop)
    }

    fn set(&self, id: Uuid, activity: Activity) -> bool {
        let mut entries = self.entries();
        let Some(entry) = entries.get_mut(&id) else { return false };
        let is_new = discriminant(&entry.activity) != discriminant(&activity);
        if activity == Activity::Launching {
            entry.launched_at = Some(SystemTime::now());
        }
        entry.activity = activity;
        is_new
    }

    pub fn stop(&self, id: Uuid) {
        if let Some(entry) = self.entries().get(&id) {
            entry.stop.notify_one();
        }
    }

    pub fn end(&self, id: Uuid, result: Result<(), Failure>) {
        match result {
            Ok(()) => {
                self.entries().remove(&id);
            }
            Err(code) => {
                self.set(id, Activity::Failed { code });
            }
        }
    }
}

pub fn show(app: &AppHandle) {
    let _ = app.emit_to(windows::MAIN, ACTIVITIES_EVENT, app.state::<Activities>().list());
}

pub fn change(app: &AppHandle, id: Uuid, activity: Activity) {
    if app.state::<Activities>().set(id, activity) {
        discord::refresh(app);
    }
    show(app);
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    fn game(name: &str) -> Game {
        Game { name: name.into(), loader: Loader::Fabric, version: "1.21.4".into() }
    }

    #[test]
    fn the_last_launched_game_is_the_one_being_played() {
        let (activities, first, second) = (Activities::default(), Uuid::from_u128(1), Uuid::from_u128(2));
        let playing = || activities.playing().map(|(game, _)| game.name);
        activities.begin(first, game("first"));
        activities.begin(second, game("second"));
        assert!(activities.set(first, Activity::Downloading { done: 0, total: 2 }));
        assert!(!activities.set(first, Activity::Downloading { done: 1, total: 2 }));
        assert_eq!((playing(), activities.downloading()), (None, Some(game("first"))));
        activities.set(first, Activity::Launching);
        std::thread::sleep(std::time::Duration::from_millis(20));
        activities.set(second, Activity::Launching);
        activities.set(first, Activity::Running);
        assert_eq!((playing(), activities.downloading()), (Some("second".into()), None));
        activities.end(second, Err(Failure::Crashed));
        assert_eq!(playing(), Some("first".into()));
        activities.end(first, Ok(()));
        assert_eq!(playing(), None);
    }

    #[test]
    fn an_instance_starts_once_until_it_ends_or_fails() {
        let (activities, id) = (Activities::default(), Uuid::nil());
        assert!(activities.begin(id, game("a")).is_some() && activities.begin(id, game("a")).is_none() && !activities.has_games());
        activities.set(id, Activity::Running);
        assert!(activities.is_busy(id) && activities.is_any_busy() && activities.has_games());
        activities.end(id, Err(Failure::Crashed));
        assert!(!activities.is_busy(id) && !activities.is_any_busy() && !activities.has_games());
        assert_eq!(serde_json::to_value(activities.list()).unwrap(), json!({ id.to_string(): { "kind": "failed", "code": "crashed" } }));
        assert!(activities.begin(id, game("a")).is_some());
        activities.end(id, Ok(()));
        assert!(activities.list().is_empty());
    }
}