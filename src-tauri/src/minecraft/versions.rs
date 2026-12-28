use crate::backend::CLIENT;
use crate::backend::api::ApiError;
use serde::Deserialize;
use serde::de::DeserializeOwned;
use std::time::Duration;

const MANIFEST_URL: &str = "https://piston-meta.mojang.com/mc/game/version_manifest_v2.json";
pub const LIST_LIMIT: Duration = Duration::from_secs(15);

#[derive(Deserialize)]
pub struct Manifest {
    pub latest: Latest,
    pub versions: Vec<Version>
}

#[derive(Deserialize)]
pub struct Latest {
    pub release: String
}

#[derive(Deserialize)]
pub struct Version {
    pub id: String,
    pub url: String,
    pub sha1: String,
    #[serde(rename = "type")]
    kind: String
}

impl Manifest {
    pub fn releases(self) -> Vec<String> {
        self.versions.into_iter().filter(|version| version.kind == "release").map(|version| version.id).collect()
    }
}

pub async fn load<T: DeserializeOwned>(url: &str) -> reqwest::Result<T> {
    CLIENT.get(url).timeout(LIST_LIMIT).send().await?.error_for_status()?.json().await
}

pub async fn manifest() -> reqwest::Result<Manifest> {
    load(MANIFEST_URL).await
}

pub fn unavailable(_: reqwest::Error) -> ApiError {
    ApiError::local("versions-unavailable")
}

pub fn is_version(name: &str) -> bool {
    name.len() <= 64
        && name.starts_with(|first: char| first.is_ascii_alphanumeric())
        && name.bytes().all(|byte| byte.is_ascii_alphanumeric() || b".-_+".contains(&byte))
}

#[tauri::command]
pub async fn get_minecraft_versions() -> Result<Vec<String>, ApiError> {
    manifest().await.map(Manifest::releases).map_err(unavailable)
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn offers_only_releases() {
        let version = |id: &str, kind: &str| json!({ "id": id, "type": kind, "url": "", "sha1": "" });
        let versions = [version("25w14a", "snapshot"), version("1.21.5", "release"), version("b1.7.3", "old_beta"), version("1.21.4", "release")];
        let manifest: Manifest = serde_json::from_value(json!({ "latest": { "release": "1.21.5" }, "versions": versions })).unwrap();
        assert_eq!(manifest.releases(), ["1.21.5", "1.21.4"]);
    }

    #[test]
    fn knows_a_safe_version_name() {
        assert!(is_version("1.21.1") && is_version("10.13.4.1614-1.7.10") && is_version("0.20.0-beta.9"));
        assert!(!is_version("") && !is_version("../x") && !is_version(".hidden") && !is_version("a/b"));
    }
}