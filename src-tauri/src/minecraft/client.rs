use crate::application::storage::files;
use crate::backend::CLIENT;
use reqwest::Url;
use serde::Deserialize;
use serde::de::DeserializeOwned;
use sha1::{Digest, Sha1};
use std::fs;
use std::path::{Path, PathBuf};
use std::time::Duration;
use tauri::async_runtime::spawn_blocking;
use tokio::sync::Mutex;

const MANIFEST_URL: &str = "https://piston-meta.mojang.com/mc/game/version_manifest_v2.json";
const DOWNLOAD_LIMIT: Duration = Duration::from_secs(300);
const JAR_FILE: &str = "client.jar";
const HASH_FILE: &str = "client.sha1";

static IS_CHECKED: Mutex<bool> = Mutex::const_new(false);

#[derive(Deserialize)]
struct Manifest {
    latest: Latest,
    versions: Vec<Version>
}

#[derive(Deserialize)]
struct Latest {
    release: String
}

#[derive(Deserialize)]
struct Version {
    id: String,
    url: String
}

#[derive(Deserialize)]
struct Details {
    downloads: Downloads
}

#[derive(Deserialize)]
struct Downloads {
    client: Download
}

#[derive(Deserialize)]
struct Download {
    url: String,
    sha1: String
}

fn is_mojang(url: &str) -> bool {
    Url::parse(url).is_ok_and(|url| {
        url.scheme() == "https" && url.host_str().is_some_and(|host| host == "mojang.com" || host.ends_with(".mojang.com"))
    })
}

fn hash_of(content: &[u8]) -> String {
    Sha1::digest(content).iter().map(|byte| format!("{byte:02x}")).collect()
}

async fn load<T: DeserializeOwned>(url: &str) -> Option<T> {
    CLIENT.get(url).send().await.ok()?.error_for_status().ok()?.json().await.ok()
}

async fn latest_client() -> Option<Download> {
    let Manifest { latest, versions } = load(MANIFEST_URL).await?;
    let version = versions.into_iter().find(|version| version.id == latest.release && is_mojang(&version.url))?;
    let details: Details = load(&version.url).await?;
    Some(details.downloads.client).filter(|client| is_mojang(&client.url))
}

async fn update(dir: &Path) -> Option<()> {
    let Download { url, sha1 } = latest_client().await?;
    let (jar, hash) = (dir.join(JAR_FILE), dir.join(HASH_FILE));
    if jar.is_file() && fs::read_to_string(&hash).is_ok_and(|saved| saved == sha1) {
        return Some(());
    }
    let answer = CLIENT.get(url).timeout(DOWNLOAD_LIMIT).send().await.ok()?.error_for_status().ok()?;
    let content = answer.bytes().await.ok()?;
    let save = move || (hash_of(&content) == sha1).then(|| files::save(&jar, &content).and_then(|()| files::save(&hash, &sha1)));
    spawn_blocking(save).await.ok()??.ok()
}

pub async fn jar(dir: &Path) -> Option<PathBuf> {
    let path = dir.join(JAR_FILE);
    let mut is_checked = IS_CHECKED.lock().await;
    if !*is_checked || !path.is_file() {
        let _ = update(dir).await;
        *is_checked = path.is_file();
    }
    is_checked.then_some(path)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn trusts_only_mojang() {
        assert!(is_mojang("https://piston-data.mojang.com/v1/objects/x/client.jar"));
        assert!(!is_mojang("http://piston-data.mojang.com/x") && !is_mojang("https://evilmojang.com/x"));
    }

    #[test]
    fn hashes_like_mojang() {
        assert_eq!(hash_of(b"abc"), "a9993e364706816aba3e25717850c26c9cd0d89d");
    }
}