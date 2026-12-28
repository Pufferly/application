use crate::application::storage::saved::Saved;
use crate::backend::account::Account;
use crate::backend::api::ApiError;
use crate::minecraft::item_icons::is_item;
use crate::minecraft::loaders::Loader;
use crate::minecraft::versions::is_version;
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::time::{SystemTime, UNIX_EPOCH};
use tauri::{AppHandle, State};
use uuid::Uuid;

const INSTANCES: Saved<HashMap<String, Vec<Instance>>> = Saved::file("instances.json");
const LONGEST_NAME: usize = 32;

#[derive(Clone, Debug, PartialEq, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Instance {
    id: Uuid,
    name: String,
    icon: String,
    loader: Loader,
    minecraft_version: String,
    loader_version: Option<String>,
    created_at: u64
}

#[derive(Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NewInstance {
    name: String,
    icon: String,
    loader: Loader,
    minecraft_version: String,
    loader_version: Option<String>
}

impl NewInstance {
    fn is_valid(&self) -> bool {
        let name_length = self.name.trim().chars().count();
        (1..=LONGEST_NAME).contains(&name_length)
            && is_item(&self.icon)
            && is_version(&self.minecraft_version)
            && self.loader_version.as_deref().is_none_or(is_version)
            && self.loader_version.is_none() == (self.loader == Loader::Vanilla)
    }

    fn create(self, created_at: u64) -> Option<Instance> {
        self.is_valid().then(|| Instance {
            id: Uuid::new_v4(),
            name: self.name.trim().into(),
            icon: self.icon,
            loader: self.loader,
            minecraft_version: self.minecraft_version,
            loader_version: self.loader_version,
            created_at
        })
    }
}

fn now() -> u64 {
    SystemTime::now().duration_since(UNIX_EPOCH).map_or(0, |time| time.as_millis() as u64)
}

fn newest_first(mut instances: Vec<Instance>) -> Vec<Instance> {
    instances.sort_by_key(|instance| std::cmp::Reverse(instance.created_at));
    instances
}

#[tauri::command(async)]
pub fn get_instances(app: AppHandle, account: State<'_, Account>) -> Vec<Instance> {
    let own = account.profile_id().and_then(|player| INSTANCES.read(&app)?.remove(&player));
    newest_first(own.unwrap_or_default())
}

#[tauri::command(async)]
pub fn create_instance(app: AppHandle, account: State<'_, Account>, instance: NewInstance) -> Result<Instance, ApiError> {
    let player = account.profile_id().ok_or_else(|| ApiError::local("unauthorized"))?;
    let instance = instance.create(now()).ok_or_else(|| ApiError::local("invalid-input"))?;
    let saved = INSTANCES.change(&app, |players| players.entry(player).or_default().push(instance.clone()));
    saved.map(|()| instance).map_err(|_| ApiError::local("not-saved"))
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn reads_saved_instances_newest_first() {
        let saved = |name: &str, loader: &str, created_at: u64| json!({
            "id": Uuid::nil(), "name": name, "icon": "grass_block", "loader": loader, "minecraftVersion": "1.21.1", "loaderVersion": null, "createdAt": created_at
        });
        let instances = serde_json::from_value(json!([saved("Old", "vanilla", 1), saved("New", "neoforge", 2)])).unwrap();
        let instances = newest_first(instances);
        assert_eq!((instances[0].name.as_str(), instances[0].loader), ("New", Loader::NeoForge));
        assert_eq!(serde_json::to_value(&instances[1]).unwrap(), saved("Old", "vanilla", 1));
    }

    #[test]
    fn creates_only_a_complete_instance() {
        let draft = NewInstance {
            name: "  Мой мир  ".into(),
            icon: "grass_block".into(),
            loader: Loader::Fabric,
            minecraft_version: "1.21.1".into(),
            loader_version: Some("0.16.14".into())
        };
        let created = draft.clone().create(5).unwrap();
        assert_eq!((created.name.as_str(), created.created_at), ("Мой мир", 5));
        let is_refused = |draft: NewInstance| draft.create(5).is_none();
        assert!(is_refused(NewInstance { name: "   ".into(), ..draft.clone() }));
        assert!(is_refused(NewInstance { name: "я".repeat(LONGEST_NAME + 1), ..draft.clone() }));
        assert!(is_refused(NewInstance { loader_version: None, ..draft.clone() }));
        assert!(is_refused(NewInstance { loader: Loader::Vanilla, ..draft.clone() }));
        assert!(is_refused(NewInstance { minecraft_version: "../x".into(), ..draft }));
    }
}