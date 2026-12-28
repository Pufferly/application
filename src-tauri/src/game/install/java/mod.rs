mod adoptium;

use super::download::{self, Download, GameFile};
use super::version::VersionDetails;
use crate::game::failure::Failure;
use crate::game::folders::{Folders, inside};
use crate::minecraft::versions;
use adoptium::{Archive, Build};
use serde::Deserialize;
use std::collections::HashMap;
use std::path::{Path, PathBuf};

const RUNTIMES_URL: &str = "https://launchermeta.mojang.com/v1/products/java-runtime/2ec0cc96c44e5a76b9c8b7c39df7210883d12871/all.json";
const EXECUTABLE: &str = if cfg!(windows) {
    "bin/java.exe"
} else if cfg!(target_os = "macos") {
    "jre.bundle/Contents/Home/bin/java"
} else {
    "bin/java"
};

type Runtimes = HashMap<String, HashMap<String, Vec<Runtime>>>;

#[derive(Deserialize)]
struct Runtime {
    manifest: Download
}

#[derive(Debug, Deserialize)]
struct RuntimeFiles {
    files: HashMap<String, RuntimeFile>
}

#[derive(Debug, Deserialize)]
struct RuntimeFile {
    downloads: Option<RuntimeDownloads>,
    #[serde(default, rename = "executable")]
    is_executable: bool
}

#[derive(Debug, Deserialize)]
struct RuntimeDownloads {
    raw: Download
}

pub struct Java {
    pub executable: PathBuf,
    pub files: Vec<GameFile>,
    pub archive: Option<Archive>
}

fn platform(details: &VersionDetails, os: &str, arch: &str) -> Option<&'static str> {
    let runs_on_arm = |classifier: &str| details.libraries.iter().any(|library| library.name.ends_with(classifier));
    match (os, arch) {
        ("windows", "aarch64") if runs_on_arm(":natives-windows-arm64") => Some("windows-arm64"),
        ("windows", "x86") => Some("windows-x86"),
        ("windows", _) => Some("windows-x64"),
        ("macos", "aarch64") if runs_on_arm(":natives-macos-arm64") => Some("mac-os-arm64"),
        ("macos", _) => Some("mac-os"),
        ("linux", "x86_64") => Some("linux"),
        _ => None
    }
}

fn list_of(dir: &Path) -> PathBuf {
    dir.with_added_extension("json")
}

fn java(dir: &Path, runtime: RuntimeFiles) -> Java {
    let files = runtime.files.into_iter().filter_map(|(name, file)| {
        let path = inside(dir, &name)?;
        Some(GameFile { path, source: file.downloads?.raw, is_executable: file.is_executable })
    });
    Java { executable: dir.join(EXECUTABLE), files: files.collect(), archive: None }
}

async fn from_mojang(dir: &Path, component: &str, platform: &str) -> Result<Java, Failure> {
    let mut runtimes: Runtimes = versions::load(RUNTIMES_URL).await?;
    let runtime = runtimes.remove(platform).and_then(|mut known| known.remove(component)?.into_iter().next());
    let list = GameFile::new(list_of(dir), runtime.ok_or(Failure::JavaUnavailable)?.manifest);
    Ok(java(dir, download::read(&list).await?))
}

async fn from_adoptium(java: &Path, build: &Build) -> Result<Java, Failure> {
    let (archive, file) = build.find(java).await?;
    Ok(Java { executable: archive.executable(), files: vec![file], archive: Some(archive) })
}

pub async fn load(folders: &Folders, details: &VersionDetails) -> Result<Java, Failure> {
    let platform = platform(details, std::env::consts::OS, std::env::consts::ARCH).ok_or(Failure::JavaUnavailable)?;
    let component = details.java_component();
    let root = folders.java();
    let dir = inside(&root, &format!("{component}-{platform}")).ok_or(Failure::JavaUnavailable)?;
    if let Some(saved) = std::fs::read(list_of(&dir)).ok().and_then(|content| serde_json::from_slice(&content).ok()) {
        return Ok(java(&dir, saved));
    }
    let build = Build::of(platform, details.java_major()).ok_or(Failure::JavaUnavailable)?;
    if let Some(executable) = build.installed(&root) {
        return Ok(Java { executable, files: Vec::new(), archive: None });
    }
    match from_mojang(&dir, component, platform).await {
        Ok(java) => Ok(java),
        Err(failure) => from_adoptium(&root, &build).await.map_err(|_| failure)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    fn details(library: &str) -> VersionDetails {
        let source = json!({ "id": "1", "url": "", "sha1": "", "size": 1 });
        serde_json::from_value(json!({
            "type": "release", "mainClass": "Main", "assetIndex": source, "downloads": { "client": source }, "libraries": [{ "name": library }]
        })).unwrap()
    }

    #[test]
    fn an_old_game_on_a_new_mac_gets_java_for_intel() {
        assert_eq!(platform(&details("org.lwjgl:lwjgl:3.3.3:natives-macos-arm64"), "macos", "aarch64"), Some("mac-os-arm64"));
        assert_eq!(platform(&details("org.lwjgl:lwjgl:3.2.2"), "macos", "aarch64"), Some("mac-os"));
        assert_eq!(platform(&details("org.lwjgl:lwjgl:3.2.2"), "windows", "aarch64"), Some("windows-x64"));
        assert_eq!(platform(&details("org.lwjgl:lwjgl:3.2.2"), "linux", "aarch64"), None);
    }

    #[test]
    fn takes_only_files_and_keeps_them_inside() {
        let raw = json!({ "raw": { "url": "", "sha1": "", "size": 1 } });
        let runtime = serde_json::from_value(json!({ "files": {
            "bin": { "type": "directory" },
            "bin/java": { "type": "file", "executable": true, "downloads": raw },
            "../java": { "type": "file", "executable": true, "downloads": raw },
            "legal/a": { "type": "link", "target": "../b" }
        } })).unwrap();
        let files = java(Path::new("java"), runtime).files;
        assert_eq!(files.len(), 1);
        assert!(files[0].is_executable && files[0].path == Path::new("java").join("bin").join("java"));
    }
}