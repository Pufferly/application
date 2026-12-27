use crate::application::storage::saved::Saved;
use crate::backend::account::Account;
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use tauri::{AppHandle, State};
use uuid::Uuid;

const INSTANCES: Saved<HashMap<String, Vec<Instance>>> = Saved::file("instances.json");

#[derive(Clone, Copy, Debug, PartialEq, Deserialize, Serialize)]
#[serde(rename_all = "lowercase")]
enum Loader {
    Vanilla,
    Fabric,
    Forge,
    NeoForge,
    Quilt
}

#[derive(Clone, Debug, PartialEq, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Instance {
    id: Uuid,
    name: String,
    icon: String,
    loader: Loader,
    minecraft_version: String,
    created_at: u64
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

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn reads_saved_instances_newest_first() {
        let saved = |name: &str, loader: &str, created_at: u64| json!({
            "id": Uuid::nil(), "name": name, "icon": "grass_block", "loader": loader, "minecraftVersion": "1.21.1", "createdAt": created_at
        });
        let instances = serde_json::from_value(json!([saved("Old", "vanilla", 1), saved("New", "neoforge", 2)])).unwrap();
        let instances = newest_first(instances);
        assert_eq!((instances[0].name.as_str(), instances[0].loader), ("New", Loader::NeoForge));
        assert_eq!(serde_json::to_value(&instances[1]).unwrap(), saved("Old", "vanilla", 1));
    }
}