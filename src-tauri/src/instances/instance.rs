use crate::minecraft::items::icons::is_item;
use crate::minecraft::loaders::Loader;
use crate::minecraft::versions::is_version;
use serde::{Deserialize, Serialize};
use uuid::Uuid;

const LONGEST_NAME: usize = 32;
const PACK_ICON: &str = "grass_block";

#[derive(Clone, Debug, PartialEq, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PackOrigin {
    pub project_id: String,
    pub slug: String,
    pub version_id: String,
    pub version: String
}

#[derive(Clone, Debug, PartialEq, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Instance {
    pub id: Uuid,
    pub name: String,
    icon: String,
    pub loader: Loader,
    pub minecraft_version: String,
    pub loader_version: Option<String>,
    #[serde(default)]
    pub has_cover: bool,
    created_at: u64,
    #[serde(default)]
    last_played_at: Option<u64>,
    #[serde(default)]
    played_seconds: u64,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub pack: Option<PackOrigin>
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

pub fn is_name(name: &str) -> bool {
    (1..=LONGEST_NAME).contains(&name.trim().chars().count())
}

impl NewInstance {
    pub fn of_pack(name: &str, loader: Loader, minecraft_version: String, loader_version: Option<String>) -> Self {
        Self { name: name.into(), icon: PACK_ICON.into(), loader, minecraft_version, loader_version }
    }

    fn is_valid(&self) -> bool {
        is_name(&self.name)
            && is_item(&self.icon)
            && is_version(&self.minecraft_version)
            && self.loader_version.as_deref().is_none_or(is_version)
            && self.loader_version.is_none() == (self.loader == Loader::Vanilla)
    }

    pub fn create(self, id: Uuid, has_cover: bool, created_at: u64) -> Option<Instance> {
        self.is_valid().then(|| Instance {
            id,
            name: self.name.trim().into(),
            icon: self.icon,
            loader: self.loader,
            minecraft_version: self.minecraft_version,
            loader_version: self.loader_version,
            has_cover,
            created_at,
            last_played_at: None,
            played_seconds: 0,
            pack: None
        })
    }
}

impl Instance {
    pub fn open(&mut self, now: u64) {
        self.last_played_at = Some(now);
    }

    pub fn add_played(&mut self, seconds: u64) {
        self.played_seconds = self.played_seconds.saturating_add(seconds);
    }
}

pub fn newest_first(mut instances: Vec<Instance>) -> Vec<Instance> {
    instances.sort_by_key(|instance| std::cmp::Reverse(instance.created_at));
    instances
}

pub fn replace(instances: &mut [Instance], next: Instance) -> Option<Instance> {
    let known = instances.iter_mut().find(|instance| instance.id == next.id)?;
    let Instance { created_at, last_played_at, played_seconds, .. } = *known;
    let pack = known.pack.take();
    *known = Instance { created_at, last_played_at, played_seconds, pack, ..next };
    Some(known.clone())
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn reads_saved_instances_newest_first() {
        let saved = |name: &str, loader: &str, created_at: u64| json!({
            "id": Uuid::nil(), "name": name, "icon": "grass_block", "loader": loader, "minecraftVersion": "1.21.1", "loaderVersion": null, "hasCover": false, "createdAt": created_at, "lastPlayedAt": null, "playedSeconds": 0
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
        let created = draft.clone().create(Uuid::nil(), false, 5).unwrap();
        assert_eq!((created.name.as_str(), created.created_at), ("Мой мир", 5));
        let is_refused = |draft: NewInstance| draft.create(Uuid::nil(), false, 5).is_none();
        assert!(is_refused(NewInstance { name: "   ".into(), ..draft.clone() }));
        assert!(is_refused(NewInstance { name: "я".repeat(LONGEST_NAME + 1), ..draft.clone() }));
        assert!(is_refused(NewInstance { loader_version: None, ..draft.clone() }));
        assert!(is_refused(NewInstance { loader: Loader::Vanilla, ..draft.clone() }));
        assert!(is_refused(NewInstance { minecraft_version: "../x".into(), ..draft }));
    }

    #[test]
    fn changes_only_the_chosen_instance() {
        let made = |id: u128, name: &str, created_at: u64| {
            let draft = NewInstance { name: name.into(), icon: "tnt".into(), loader: Loader::Vanilla, minecraft_version: "1.21.1".into(), loader_version: None };
            draft.create(Uuid::from_u128(id), false, created_at).unwrap()
        };
        let mut instances = vec![made(1, "One", 1), made(2, "Two", 2)];
        instances[1].open(7);
        instances[1].add_played(60);
        let pack = PackOrigin { project_id: "a".into(), slug: "aged".into(), version_id: "b".into(), version: "1.0".into() };
        instances[1].pack = Some(pack.clone());
        let changed = replace(&mut instances, made(2, "New", 9)).unwrap();
        assert_eq!((changed.name.as_str(), changed.created_at), ("New", 2));
        assert_eq!((changed.last_played_at, changed.played_seconds), (Some(7), 60));
        assert_eq!(changed.pack, Some(pack));
        assert_eq!(instances, [made(1, "One", 1), changed]);
        assert!(replace(&mut instances, made(3, "Three", 9)).is_none());
    }

    #[test]
    fn reads_an_instance_saved_before_covers_and_play_time() {
        let saved = json!({ "id": Uuid::nil(), "name": "Old", "icon": "tnt", "loader": "vanilla", "minecraftVersion": "1.21.1", "loaderVersion": null, "createdAt": 1 });
        let instance = serde_json::from_value::<Instance>(saved).unwrap();
        assert_eq!((instance.has_cover, instance.last_played_at, instance.played_seconds), (false, None, 0));
    }
}