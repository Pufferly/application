use super::failure::Failure;
use crate::application::ui::windows;
use serde::Serialize;
use std::collections::HashMap;
use std::sync::{Arc, Mutex, MutexGuard, PoisonError};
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

struct Entry {
    activity: Activity,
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

    pub fn has_games(&self) -> bool {
        self.entries().values().any(|entry| matches!(entry.activity, Activity::Launching | Activity::Running | Activity::Stopping))
    }

    pub fn begin(&self, id: Uuid) -> Option<Arc<Notify>> {
        let mut entries = self.entries();
        if entries.get(&id).is_some_and(|entry| !matches!(entry.activity, Activity::Failed { .. })) {
            return None;
        }
        let stop = Arc::new(Notify::new());
        entries.insert(id, Entry { activity: Activity::Preparing, stop: stop.clone() });
        Some(stop)
    }

    fn set(&self, id: Uuid, activity: Activity) {
        if let Some(entry) = self.entries().get_mut(&id) {
            entry.activity = activity;
        }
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
            Err(code) => self.set(id, Activity::Failed { code })
        }
    }
}

pub fn show(app: &AppHandle) {
    let _ = app.emit_to(windows::MAIN, ACTIVITIES_EVENT, app.state::<Activities>().list());
}

pub fn change(app: &AppHandle, id: Uuid, activity: Activity) {
    app.state::<Activities>().set(id, activity);
    show(app);
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn an_instance_starts_once_until_it_ends_or_fails() {
        let (activities, id) = (Activities::default(), Uuid::nil());
        assert!(activities.begin(id).is_some() && activities.begin(id).is_none() && !activities.has_games());
        activities.set(id, Activity::Running);
        assert!(activities.is_busy(id) && activities.has_games());
        activities.end(id, Err(Failure::Crashed));
        assert!(!activities.is_busy(id) && !activities.has_games());
        assert_eq!(serde_json::to_value(activities.list()).unwrap(), json!({ id.to_string(): { "kind": "failed", "code": "crashed" } }));
        assert!(activities.begin(id).is_some());
        activities.end(id, Ok(()));
        assert!(activities.list().is_empty());
    }
}