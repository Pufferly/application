use super::versions::{self, Manifest, load};
use crate::application::storage::files;
use crate::application::storage::launcher::language::Language;
use crate::backend::CLIENT;
use reqwest::Url;
use serde::Deserialize;
use sha1::{Digest, Sha1};
use std::collections::HashMap;
use std::fs;
use std::path::{Path, PathBuf};
use std::time::Duration;
use tauri::async_runtime::spawn_blocking;
use tokio::sync::Mutex;

const RESOURCES_URL: &str = "https://resources.download.minecraft.net";
const DOWNLOAD_LIMIT: Duration = Duration::from_secs(300);
const HOSTS: [&str; 2] = [".mojang.com", ".minecraft.net"];
const JAR_FILE: &str = "client.jar";
const HASH_FILE: &str = "client.sha1";

static IS_CHECKED: Mutex<bool> = Mutex::const_new(false);

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Details {
    downloads: Downloads,
    asset_index: Download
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

#[derive(Deserialize)]
struct AssetIndex {
    objects: HashMap<String, Asset>
}

#[derive(Deserialize)]
struct Asset {
    hash: String
}

pub fn is_mojang(url: &str) -> bool {
    Url::parse(url).is_ok_and(|url| {
        url.scheme() == "https" && url.host_str().is_some_and(|host| HOSTS.iter().any(|known| host.ends_with(known)))
    })
}

pub fn hash_of(content: &[u8]) -> String {
    Sha1::digest(content).iter().map(|byte| format!("{byte:02x}")).collect()
}

async fn latest_details() -> Option<Details> {
    let Manifest { latest, versions } = versions::manifest().await.ok()?;
    let version = versions.into_iter().find(|version| version.id == latest.release && is_mojang(&version.url))?;
    load(&version.url).await.ok()
}

async fn download(url: &str, sha1: &str) -> Option<Vec<u8>> {
    let answer = CLIENT.get(url).timeout(DOWNLOAD_LIMIT).send().await.ok()?.error_for_status().ok()?;
    let content = answer.bytes().await.ok()?;
    (hash_of(&content) == sha1).then(|| content.to_vec())
}

async fn update(dir: &Path) -> Option<()> {
    let Download { url, sha1 } = latest_details().await?.downloads.client;
    let (jar, hash) = (dir.join(JAR_FILE), dir.join(HASH_FILE));
    if jar.is_file() && fs::read_to_string(&hash).is_ok_and(|saved| saved == sha1) {
        return Some(());
    }
    let content = if is_mojang(&url) { download(&url, &sha1).await? } else { return None };
    for language in [Language::Ru, Language::Uk] {
        let _ = fs::remove_file(names_path(dir, language));
    }
    let save = move || files::save(&jar, &content).and_then(|()| files::save(&hash, &sha1));
    spawn_blocking(save).await.ok()?.ok()
}

fn names_path(dir: &Path, language: Language) -> PathBuf {
    dir.join(format!("names-{}.json", language.code()))
}

pub async fn translated_names(dir: &Path, language: Language) -> Option<Vec<u8>> {
    let path = names_path(dir, language);
    if let Ok(names) = fs::read(&path) {
        return Some(names);
    }
    let Download { url, .. } = latest_details().await?.asset_index;
    let index: AssetIndex = if is_mojang(&url) { load(&url).await.ok()? } else { return None };
    let Asset { hash } = index.objects.get(&format!("minecraft/lang/{}.json", language.game_code()))?;
    let names = download(&format!("{RESOURCES_URL}/{}/{hash}", hash.get(..2)?), hash).await?;
    let _ = files::save(&path, &names);
    Some(names)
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
        assert!(is_mojang("https://piston-data.mojang.com/v1/objects/x/client.jar") && is_mojang("https://libraries.minecraft.net/a.jar"));
        assert!(!is_mojang("http://piston-data.mojang.com/x") && !is_mojang("https://evilmojang.com/x"));
    }

    #[test]
    fn hashes_like_mojang() {
        assert_eq!(hash_of(b"abc"), "a9993e364706816aba3e25717850c26c9cd0d89d");
    }
}