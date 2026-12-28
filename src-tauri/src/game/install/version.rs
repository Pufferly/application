use super::download::{self, Download, GameFile};
use super::rules::{self, OS, Rule};
use crate::game::failure::Failure;
use crate::game::folders::{Folders, inside};
use crate::minecraft::versions;
use serde::Deserialize;
use std::collections::HashMap;
use std::fs;
use std::path::{Path, PathBuf};

const RESOURCES_URL: &str = "https://resources.download.minecraft.net";
const OLDEST_JAVA: &str = "jre-legacy";
const OLDEST_JAVA_MAJOR: u32 = 8;

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct VersionDetails {
    #[serde(rename = "type")]
    pub kind: String,
    pub main_class: String,
    pub asset_index: Named,
    downloads: Downloads,
    java_version: Option<JavaVersion>,
    #[serde(default)]
    pub libraries: Vec<Library>,
    #[serde(default)]
    pub logging: Logging,
    #[serde(default)]
    pub arguments: Arguments,
    pub minecraft_arguments: Option<String>
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LoaderDetails {
    main_class: String,
    #[serde(default)]
    libraries: Vec<Library>,
    #[serde(default)]
    arguments: Arguments,
    minecraft_arguments: Option<String>
}

#[derive(Debug, Deserialize)]
pub struct Named {
    pub id: String,
    #[serde(flatten)]
    source: Download
}

#[derive(Debug, Deserialize)]
struct Downloads {
    client: Download
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct JavaVersion {
    component: String,
    major_version: u32
}

#[derive(Debug, Default, Deserialize)]
pub struct Logging {
    pub client: Option<LogSettings>
}

#[derive(Debug, Deserialize)]
pub struct LogSettings {
    pub argument: String,
    pub file: Named
}

#[derive(Debug, Default, Deserialize)]
pub struct Arguments {
    #[serde(default)]
    pub game: Vec<Argument>,
    #[serde(default)]
    pub jvm: Vec<Argument>
}

#[derive(Clone, Debug, Deserialize)]
#[serde(untagged)]
pub enum Argument {
    Plain(String),
    Ruled { rules: Vec<Rule>, value: Values }
}

#[derive(Clone, Debug, Deserialize)]
#[serde(untagged)]
pub enum Values {
    One(String),
    Many(Vec<String>)
}

#[derive(Debug, Deserialize)]
pub struct Library {
    pub name: String,
    #[serde(default)]
    downloads: LibraryDownloads,
    #[serde(default)]
    natives: HashMap<String, String>,
    #[serde(default)]
    rules: Vec<Rule>
}

#[derive(Debug, Default, Deserialize)]
struct LibraryDownloads {
    artifact: Option<Artifact>,
    #[serde(default)]
    classifiers: HashMap<String, Artifact>
}

#[derive(Debug, Deserialize)]
struct Artifact {
    path: String,
    #[serde(flatten)]
    source: Download
}

#[derive(Debug, Deserialize)]
pub struct AssetIndex {
    pub objects: HashMap<String, Asset>,
    #[serde(default, rename = "virtual")]
    pub is_virtual: bool,
    #[serde(default)]
    pub map_to_resources: bool
}

#[derive(Debug, Deserialize)]
pub struct Asset {
    hash: String,
    pub size: u64
}

impl Asset {
    pub fn path(&self, assets: &Path) -> Option<PathBuf> {
        let is_hash = self.hash.len() == 40 && self.hash.bytes().all(|byte| byte.is_ascii_hexdigit());
        is_hash.then(|| assets.join("objects").join(&self.hash[..2]).join(&self.hash))
    }

    fn file(&self, assets: &Path) -> Option<GameFile> {
        let url = format!("{RESOURCES_URL}/{}/{}", self.hash.get(..2)?, self.hash);
        Some(GameFile::new(self.path(assets)?, Download { url, checksum: self.hash.clone(), size: self.size }))
    }
}

impl Library {
    pub fn is_used(&self, os: &str) -> bool {
        rules::allow(&self.rules, os, &[])
    }

    pub fn path(&self) -> Option<&str> {
        self.downloads.artifact.as_ref().map(|artifact| artifact.path.as_str())
    }

    pub fn jar(&self, libraries: &Path) -> Option<GameFile> {
        self.downloads.artifact.as_ref().filter(|artifact| !artifact.source.url.is_empty())?.file(libraries)
    }

    fn is_same(&self, other: &Library) -> bool {
        let kind = |library: &Library| {
            let mut parts = library.name.split(":").map(String::from);
            (parts.next(), parts.next(), parts.nth(1))
        };
        kind(self) == kind(other)
    }

    pub fn natives(&self, os: &str, libraries: &Path) -> Option<GameFile> {
        let classifier = self.natives.get(os)?.replace("${arch}", if cfg!(target_pointer_width = "64") { "64" } else { "32" });
        self.downloads.classifiers.get(&classifier)?.file(libraries)
    }
}

impl Artifact {
    fn file(&self, libraries: &Path) -> Option<GameFile> {
        Some(GameFile::new(inside(libraries, &self.path)?, self.source.clone()))
    }
}

impl VersionDetails {
    pub fn java_component(&self) -> &str {
        self.java_version.as_ref().map_or(OLDEST_JAVA, |java| &java.component)
    }

    pub fn java_major(&self) -> u32 {
        self.java_version.as_ref().map_or(OLDEST_JAVA_MAJOR, |java| java.major_version)
    }

    pub fn used_libraries(&self) -> impl Iterator<Item = &Library> {
        self.libraries.iter().filter(|library| library.is_used(OS))
    }

    pub fn with_loader(mut self, loader: LoaderDetails) -> Self {
        let LoaderDetails { main_class, libraries, arguments, minecraft_arguments } = loader;
        self.libraries.retain(|library| !library.natives.is_empty() || !libraries.iter().any(|other| other.is_same(library)));
        self.libraries.splice(0..0, libraries);
        self.arguments.game.extend(arguments.game);
        self.arguments.jvm.extend(arguments.jvm);
        self.minecraft_arguments = minecraft_arguments.or(self.minecraft_arguments);
        Self { main_class, ..self }
    }

    pub fn log_file(&self, assets: &Path) -> Option<GameFile> {
        let Named { id, source } = &self.logging.client.as_ref()?.file;
        Some(GameFile::new(inside(&assets.join("log_configs"), id)?, source.clone()))
    }

    pub async fn load_assets(&self, assets: &Path) -> Result<AssetIndex, Failure> {
        let Named { id, source } = &self.asset_index;
        let path = inside(&assets.join("indexes"), &format!("{id}.json")).ok_or(Failure::DownloadFailed)?;
        download::read(&GameFile::new(path, source.clone())).await
    }

    pub fn files(&self, folders: &Folders, version: &str, assets: &AssetIndex) -> Vec<GameFile> {
        let (libraries, assets_dir) = (folders.libraries(), folders.assets());
        let mut files = vec![GameFile::new(folders.client(version), self.downloads.client.clone())];
        files.extend(self.log_file(&assets_dir));
        files.extend(self.used_libraries().flat_map(|library| [library.jar(&libraries), library.natives(OS, &libraries)]).flatten());
        files.extend(assets.objects.values().filter_map(|asset| asset.file(&assets_dir)));
        files
    }
}

pub async fn load(folders: &Folders, version: &str) -> Result<VersionDetails, Failure> {
    let path = folders.version(version).join(format!("{version}.json"));
    match versions::manifest().await {
        Ok(manifest) => {
            let known = manifest.versions.into_iter().find(|known| known.id == version).ok_or(Failure::VersionUnavailable)?;
            let content = download::small(&known.url, &known.sha1, &path).await?;
            serde_json::from_slice(&content).map_err(|_| Failure::VersionUnavailable)
        }
        Err(error) => {
            let saved = fs::read(path).map_err(|_| Failure::from(error))?;
            serde_json::from_slice(&saved).map_err(|_| Failure::VersionUnavailable)
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    fn details() -> VersionDetails {
        let sha1 = "a".repeat(40);
        let file = |path: &str| json!({ "path": path, "url": "https://libraries.minecraft.net/x.jar", "sha1": sha1, "size": 1 });
        let source = |id: &str| json!({ "id": id, "url": "https://piston-meta.mojang.com/x", "sha1": sha1, "size": 1 });
        serde_json::from_value(json!({
            "type": "release", "mainClass": "Main", "assetIndex": source("5"), "downloads": { "client": source("client") },
            "logging": { "client": { "argument": "-Dx=${path}", "file": source("client.xml") } },
            "libraries": [
                { "name": "a:a:1", "downloads": { "artifact": file("a/a.jar") } },
                { "name": "b:b:1", "downloads": { "artifact": file("../b.jar") } },
                { "name": "c:c:1", "downloads": { "artifact": file("c/c.jar") }, "rules": [{ "action": "allow", "os": { "name": "nothing" } }] },
                { "name": "d:d:1", "natives": { OS: "natives-${arch}" }, "downloads": { "classifiers": { "natives-64": file("d/d.jar") } } }
            ]
        })).unwrap()
    }

    #[test]
    fn needs_only_the_files_of_this_system() {
        let folders = Folders::in_dir("root".into());
        let hash = "0123456789abcdef0123456789abcdef01234567";
        let assets = serde_json::from_value(json!({ "objects": {
            "a.ogg": { "hash": hash, "size": 1 }, "b.ogg": { "hash": hash, "size": 1 }, "c.ogg": { "hash": "../../x", "size": 1 }
        } })).unwrap();
        let files = download::without_repeats(details().files(&folders, "1.21.4", &assets));
        let mut expected = [
            folders.client("1.21.4"),
            folders.libraries().join("a").join("a.jar"),
            folders.libraries().join("d").join("d.jar"),
            folders.assets().join("log_configs").join("client.xml"),
            folders.assets().join("objects").join("01").join(hash)
        ];
        expected.sort_unstable();
        assert_eq!(files.into_iter().map(|file| file.path).collect::<Vec<_>>(), expected);
    }

    #[test]
    fn a_loader_puts_its_libraries_first_and_replaces_the_same_ones() {
        let file = |path: &str, url: &str| json!({ "path": path, "url": url, "sha1": "", "size": 1 });
        let loader = serde_json::from_value(json!({
            "mainClass": "Loader", "arguments": { "game": ["--mods"], "jvm": [] },
            "libraries": [
                { "name": "a:a:2", "downloads": { "artifact": file("a/a-2.jar", "https://maven.fabricmc.net/a") } },
                { "name": "made:made:1", "downloads": { "artifact": file("made.jar", "") } }
            ]
        })).unwrap();
        let details = details().with_loader(loader);
        assert_eq!(details.main_class, "Loader");
        assert_eq!(details.libraries.iter().map(|library| library.name.as_str()).collect::<Vec<_>>(), ["a:a:2", "made:made:1", "b:b:1", "c:c:1", "d:d:1"]);
        assert!(details.libraries[1].path().is_some() && details.libraries[1].jar(Path::new("x")).is_none());
        assert_eq!(details.arguments.game.len(), 1);
    }

    #[test]
    fn an_old_version_gets_the_oldest_java() {
        assert_eq!((details().java_component(), details().java_major()), (OLDEST_JAVA, OLDEST_JAVA_MAJOR));
    }
}