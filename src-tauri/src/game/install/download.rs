use crate::backend::CLIENT;
use crate::game::failure::Failure;
use crate::minecraft::client::{hash_of, is_mojang};
use futures_util::{StreamExt, TryStreamExt, stream};
use reqwest::Url;
use serde::Deserialize;
use serde::de::DeserializeOwned;
use sha2::{Digest, Sha256, Sha512};
use std::fs;
use std::io;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicU64, Ordering};
use std::time::Duration;
use tauri::async_runtime::spawn_blocking;
use tokio::time::{interval, sleep, timeout};

const LOADER_HOSTS: [&str; 4] = ["maven.fabricmc.net", "maven.minecraftforge.net", "maven.neoforged.net", "maven.quiltmc.org"];
const PACK_HOSTS: [&str; 4] = ["cdn.modrinth.com", "github.com", "raw.githubusercontent.com", "gitlab.com"];
const ATTEMPTS: u32 = 3;
const TOGETHER: usize = 16;
const LONGEST_SILENCE: Duration = Duration::from_secs(20);
const LONGEST_DOWNLOAD: Duration = Duration::from_secs(3600);
const JAVA_URL: &str = "https://github.com/adoptium/";
const SHA1_LENGTH: usize = 40;
const SHA512_LENGTH: usize = 128;
const LARGEST_DETAILS: u64 = 32 * 1024 * 1024;
const PAUSE: Duration = Duration::from_millis(600);
const PROGRESS_STEP: Duration = Duration::from_millis(100);

static DRAFTS: AtomicU64 = AtomicU64::new(0);

#[derive(Clone, Debug, Deserialize)]
pub struct Download {
    pub url: String,
    #[serde(rename = "sha1")]
    pub checksum: String,
    pub size: u64
}

#[derive(Clone, Debug)]
pub struct GameFile {
    pub path: PathBuf,
    pub source: Download,
    pub is_executable: bool
}

impl GameFile {
    pub fn new(path: PathBuf, source: Download) -> Self {
        Self { path, source, is_executable: false }
    }

    pub fn is_ready(&self) -> bool {
        has_size(&self.path, self.source.size)
    }
}

pub fn has_size(path: &Path, size: u64) -> bool {
    fs::metadata(path).is_ok_and(|file| file.is_file() && file.len() == size)
}

#[cfg(unix)]
fn allow_running(path: &Path) -> io::Result<()> {
    use std::os::unix::fs::PermissionsExt;
    fs::set_permissions(path, fs::Permissions::from_mode(0o755))
}

#[cfg(not(unix))]
fn allow_running(_: &Path) -> io::Result<()> {
    Ok(())
}

pub fn write(path: &Path, content: &[u8], is_executable: bool) -> io::Result<()> {
    if let Some(dir) = path.parent() {
        fs::create_dir_all(dir)?;
    }
    let draft = path.with_added_extension(format!("{}-{}.part", std::process::id(), DRAFTS.fetch_add(1, Ordering::Relaxed)));
    let written = fs::write(&draft, content)
        .and_then(|()| if is_executable { allow_running(&draft) } else { Ok(()) })
        .and_then(|()| fs::rename(&draft, path));
    written.inspect_err(|_| {
        let _ = fs::remove_file(&draft);
    })
}

fn is_from(url: &str, hosts: &[&str]) -> bool {
    Url::parse(url).is_ok_and(|url| url.scheme() == "https" && url.host_str().is_some_and(|host| hosts.contains(&host)))
}

fn is_trusted(url: &str) -> bool {
    is_mojang(url) || url.starts_with(JAVA_URL) || is_from(url, &LOADER_HOSTS)
}

pub fn is_pack_source(url: &str) -> bool {
    is_from(url, &PACK_HOSTS)
}

fn is_allowed(source: &Download) -> bool {
    is_trusted(&source.url) || (source.checksum.len() == SHA512_LENGTH && is_pack_source(&source.url))
}

fn hex(bytes: &[u8]) -> String {
    bytes.iter().map(|byte| format!("{byte:02x}")).collect()
}

fn is_whole(content: &[u8], checksum: &str) -> bool {
    match checksum.len() {
        SHA1_LENGTH => hash_of(content) == checksum,
        SHA512_LENGTH => hex(&Sha512::digest(content)) == checksum,
        _ => hex(&Sha256::digest(content)) == checksum
    }
}

async fn in_time<T>(request: impl Future<Output = reqwest::Result<T>>) -> Result<T, Failure> {
    Ok(timeout(LONGEST_SILENCE, request).await.map_err(|_| Failure::NoConnection)??)
}

async fn receive(source: &Download, count: impl Fn(u64)) -> Result<Vec<u8>, Failure> {
    if !is_allowed(source) {
        return Err(Failure::DownloadFailed);
    }
    let answer = in_time(CLIENT.get(&source.url).timeout(LONGEST_DOWNLOAD).send()).await?;
    let mut answer = answer.error_for_status()?;
    let mut content = Vec::new();
    while let Some(part) = in_time(answer.chunk()).await? {
        content.extend_from_slice(&part);
        count(part.len() as u64);
        if content.len() as u64 > source.size {
            return Err(Failure::DownloadFailed);
        }
    }
    Ok(content)
}

async fn save(content: Vec<u8>, file: &GameFile) -> Result<Vec<u8>, Failure> {
    let GameFile { path, source, is_executable } = file.clone();
    let saving = spawn_blocking(move || {
        if !is_whole(&content, &source.checksum) {
            return Err(Failure::DownloadFailed);
        }
        write(&path, &content, is_executable)?;
        Ok(content)
    });
    saving.await.map_err(|_| Failure::NotSaved)?
}

async fn attempt(file: &GameFile, done: &AtomicU64) -> Result<Vec<u8>, Failure> {
    let received = AtomicU64::new(0);
    let count = |size| {
        received.fetch_add(size, Ordering::Relaxed);
        done.fetch_add(size, Ordering::Relaxed);
    };
    let saved = match receive(&file.source, count).await {
        Ok(content) => save(content, file).await,
        Err(failure) => Err(failure)
    };
    saved.inspect_err(|_| {
        done.fetch_sub(received.load(Ordering::Relaxed), Ordering::Relaxed);
    })
}

async fn fetch(file: &GameFile, done: &AtomicU64) -> Result<Vec<u8>, Failure> {
    let mut tries = 1;
    loop {
        match attempt(file, done).await {
            Err(failure) if failure != Failure::NotSaved && tries < ATTEMPTS => sleep(PAUSE * tries).await,
            result => return result
        }
        tries += 1;
    }
}

fn saved(path: &Path, sha1: &str) -> Option<Vec<u8>> {
    fs::read(path).ok().filter(|content| hash_of(content) == sha1)
}

async fn published_sha1(url: &str) -> Result<String, Failure> {
    if !is_trusted(url) {
        return Err(Failure::DownloadFailed);
    }
    let answer = in_time(CLIENT.get(format!("{url}.sha1")).timeout(LONGEST_SILENCE).send()).await?;
    let text = answer.error_for_status()?.text().await?;
    let sha1 = text.trim().get(..SHA1_LENGTH).filter(|sha1| sha1.bytes().all(|byte| byte.is_ascii_hexdigit()));
    sha1.map(str::to_lowercase).ok_or(Failure::DownloadFailed)
}

pub async fn sha1_of(url: &str) -> Result<String, Failure> {
    let mut tries = 1;
    loop {
        match published_sha1(url).await {
            Err(_) if tries < ATTEMPTS => sleep(PAUSE * tries).await,
            result => return result
        }
        tries += 1;
    }
}

pub async fn read<T: DeserializeOwned>(file: &GameFile) -> Result<T, Failure> {
    let content = small(&file.source.url, &file.source.checksum, &file.path).await?;
    serde_json::from_slice(&content).map_err(|_| Failure::DownloadFailed)
}

pub async fn small(url: &str, sha1: &str, path: &Path) -> Result<Vec<u8>, Failure> {
    if let Some(saved) = saved(path, sha1) {
        return Ok(saved);
    }
    let source = Download { url: url.into(), checksum: sha1.into(), size: LARGEST_DETAILS };
    fetch(&GameFile::new(path.into(), source), &AtomicU64::new(0)).await
}

pub fn without_repeats(mut files: Vec<GameFile>) -> Vec<GameFile> {
    files.sort_unstable_by(|one, other| one.path.cmp(&other.path));
    files.dedup_by(|one, other| one.path == other.path);
    files
}

pub async fn missing(files: Vec<GameFile>) -> Vec<GameFile> {
    spawn_blocking(move || files.into_iter().filter(|file| !file.is_ready()).collect()).await.unwrap_or_default()
}

pub async fn all(files: &[GameFile], show: impl Fn(u64, u64)) -> Result<(), Failure> {
    let total = files.iter().map(|file| file.source.size).sum();
    let done = AtomicU64::new(0);
    let work = stream::iter(files).map(Ok).try_for_each_concurrent(TOGETHER, |file| {
        let done = &done;
        async move { fetch(file, done).await.map(|_| ()) }
    });
    tokio::pin!(work);
    let mut tick = interval(PROGRESS_STEP);
    loop {
        tokio::select! {
            result = &mut work => return result,
            _ = tick.tick() => show(done.load(Ordering::Relaxed).min(total), total)
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use uuid::Uuid;

    #[test]
    fn writes_a_whole_file_and_leaves_no_draft() {
        let dir = std::env::temp_dir().join(format!("pufferly-{}", Uuid::new_v4()));
        let path = dir.join("inner").join("a.jar");
        write(&path, b"old", false).unwrap();
        write(&path, b"hello", true).unwrap();
        assert!(has_size(&path, 5) && !has_size(&path, 3));
        assert_eq!(fs::read_dir(dir.join("inner")).unwrap().count(), 1);
        fs::remove_dir_all(dir).unwrap();
    }

    #[tokio::test]
    async fn refuses_a_file_from_an_unknown_place() {
        let source = Download { url: "https://example.com/a.jar".into(), checksum: String::new(), size: 1 };
        assert_eq!(receive(&source, |_| ()).await, Err(Failure::DownloadFailed));
        assert!(is_trusted("https://github.com/adoptium/temurin21-binaries/a.zip") && !is_trusted("https://github.com/adoptium-evil/a.zip"));
    }

    #[test]
    fn a_pack_file_needs_a_strong_checksum() {
        let source = |checksum: &str| Download { url: "https://cdn.modrinth.com/a.jar".into(), checksum: checksum.into(), size: 1 };
        assert!(is_allowed(&source(&"a".repeat(SHA512_LENGTH))) && !is_allowed(&source(&"a".repeat(SHA1_LENGTH))));
    }

    #[test]
    fn checks_every_kind_of_checksum() {
        let sha512 = "ddaf35a193617abacc417349ae20413112e6fa4e89a97ea20a9eeee64b55d39a2192992a274fc1a836ba3c23a3feebbd454d4423643ce80e2a9ac94fa54ca49f";
        assert!(is_whole(b"abc", sha512) && !is_whole(b"abd", sha512));
        assert!(is_whole(b"abc", "a9993e364706816aba3e25717850c26c9cd0d89d"));
        assert!(is_whole(b"abc", "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"));
        assert!(!is_whole(b"abd", "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad") && !is_whole(b"", ""));
    }
}