use super::project::Hashes;
use crate::game::failure::Failure;
use crate::game::folders::inside;
use crate::game::install::download::{Download, GameFile, is_pack_source};
use crate::minecraft::loaders::Loader;
use serde::Deserialize;
use std::collections::HashMap;
use std::fs::{self, File};
use std::io::{self, Read};
use std::path::Path;
use zip::ZipArchive;

const INDEX_NAME: &str = "modrinth.index.json";
const LARGEST_INDEX: u64 = 32 * 1024 * 1024;
const LARGEST_CONTENT: u64 = 4 * 1024 * 1024 * 1024;
const GAME_KEY: &str = "minecraft";
const LOADER_KEYS: [(&str, Loader); 4] = [("fabric-loader", Loader::Fabric), ("forge", Loader::Forge), ("neoforge", Loader::NeoForge), ("quilt-loader", Loader::Quilt)];
const OWN_FILES: [&str; 2] = ["overrides/", "client-overrides/"];

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Index {
    format_version: u32,
    game: String,
    files: Vec<IndexFile>,
    dependencies: HashMap<String, String>
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct IndexFile {
    path: String,
    hashes: Hashes,
    #[serde(default)]
    env: Option<Env>,
    downloads: Vec<String>,
    file_size: u64
}

#[derive(Deserialize)]
struct Env {
    client: Option<String>
}

pub struct Plan {
    pub minecraft_version: String,
    pub loader: Loader,
    pub loader_version: Option<String>,
    pub files: Vec<GameFile>
}

impl IndexFile {
    fn is_for_player(&self) -> bool {
        self.env.as_ref().and_then(|env| env.client.as_deref()) != Some("unsupported")
    }

    fn into_file(self, dir: &Path) -> Option<GameFile> {
        let url = self.downloads.into_iter().find(|url| is_pack_source(url))?;
        let source = Download { url, checksum: self.hashes.sha512.to_lowercase(), size: self.file_size };
        Some(GameFile::new(inside(dir, &self.path)?, source))
    }
}

impl Index {
    fn into_plan(self, dir: &Path) -> Option<Plan> {
        if self.format_version != 1 || self.game != GAME_KEY {
            return None;
        }
        let mut dependencies = self.dependencies;
        let minecraft_version = dependencies.remove(GAME_KEY)?;
        let mut loaders = LOADER_KEYS.iter().filter_map(|(key, loader)| Some((*loader, dependencies.remove(*key)?))).collect::<Vec<_>>();
        if loaders.len() > 1 || !dependencies.is_empty() {
            return None;
        }
        let (loader, loader_version) = loaders.pop().map_or((Loader::Vanilla, None), |(loader, version)| (loader, Some(version)));
        let files = self.files.into_iter().filter(IndexFile::is_for_player).map(|file| file.into_file(dir)).collect::<Option<_>>()?;
        Some(Plan { minecraft_version, loader, loader_version, files })
    }
}

fn open(path: &Path) -> Result<ZipArchive<File>, Failure> {
    ZipArchive::new(File::open(path)?).map_err(|_| Failure::PackBroken)
}

pub fn read(archive: &Path, dir: &Path) -> Result<Plan, Failure> {
    let mut archive = open(archive)?;
    let index = archive.by_name(INDEX_NAME).map_err(|_| Failure::PackBroken)?;
    let index: Index = serde_json::from_reader(io::BufReader::new(index.take(LARGEST_INDEX))).map_err(|_| Failure::PackBroken)?;
    index.into_plan(dir).ok_or(Failure::PackBroken)
}

pub fn unpack(archive: &Path, dir: &Path) -> Result<(), Failure> {
    let mut archive = open(archive)?;
    let mut left = LARGEST_CONTENT;
    fs::create_dir_all(dir)?;
    for folder in OWN_FILES {
        for index in 0..archive.len() {
            let entry = archive.by_index(index).map_err(|_| Failure::PackBroken)?;
            let name = entry.name().map_err(|_| Failure::PackBroken)?.into_owned();
            let Some(name) = name.strip_prefix(folder).filter(|name| !name.is_empty() && !entry.is_dir()) else { continue };
            let path = inside(dir, name).ok_or(Failure::PackBroken)?;
            if let Some(parent) = path.parent() {
                fs::create_dir_all(parent)?;
            }
            let written = io::copy(&mut entry.take(left + 1), &mut File::create(path)?)?;
            left = left.checked_sub(written).ok_or(Failure::PackBroken)?;
        }
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::{Value, json};
    use std::io::Write;
    use std::path::PathBuf;
    use uuid::Uuid;
    use zip::ZipWriter;
    use zip::write::SimpleFileOptions;

    fn file(path: &str, url: &str, client: &str) -> Value {
        json!({ "path": path, "hashes": { "sha1": "x", "sha512": "AB" }, "env": { "client": client, "server": "optional" }, "downloads": [url], "fileSize": 5 })
    }

    fn plan(files: Value, dependencies: Value) -> Option<Plan> {
        let index = json!({ "formatVersion": 1, "game": "minecraft", "versionId": "1", "name": "Pack", "files": files, "dependencies": dependencies });
        serde_json::from_value::<Index>(index).unwrap().into_plan(Path::new("pack"))
    }

    fn archive(entries: &[(&str, &str)]) -> (PathBuf, PathBuf) {
        let dir = std::env::temp_dir().join(format!("pufferly-{}", Uuid::new_v4()));
        fs::create_dir_all(&dir).unwrap();
        let path = dir.join("pack.mrpack");
        let mut writer = ZipWriter::new(File::create(&path).unwrap());
        for (name, content) in entries {
            writer.start_file(*name, SimpleFileOptions::default()).unwrap();
            writer.write_all(content.as_bytes()).unwrap();
        }
        writer.finish().unwrap();
        (dir, path)
    }

    #[test]
    fn takes_the_loader_and_the_files_a_player_needs() {
        let files = json!([file("mods/a.jar", "https://cdn.modrinth.com/a.jar", "required"), file("mods/b.jar", "https://cdn.modrinth.com/b.jar", "unsupported")]);
        let found = plan(files, json!({ "minecraft": "1.21.1", "fabric-loader": "0.16.10" })).unwrap();
        assert_eq!((found.minecraft_version.as_str(), found.loader, found.loader_version.as_deref()), ("1.21.1", Loader::Fabric, Some("0.16.10")));
        assert_eq!(found.files.len(), 1);
        assert_eq!((found.files[0].path.clone(), found.files[0].source.checksum.as_str()), (Path::new("pack").join("mods").join("a.jar"), "ab"));
        assert_eq!(plan(json!([]), json!({ "minecraft": "1.21.1" })).unwrap().loader, Loader::Vanilla);
    }

    #[test]
    fn refuses_a_pack_that_is_unsafe_or_unknown() {
        let game = || json!({ "minecraft": "1.21.1" });
        let refused = |path: &str, url: &str| plan(json!([file(path, url, "required")]), game()).is_none();
        assert!(refused("../a.jar", "https://cdn.modrinth.com/a.jar"));
        assert!(refused("mods/a.jar", "https://example.com/a.jar"));
        assert!(refused("mods/a.jar", "http://cdn.modrinth.com/a.jar"));
        assert!(plan(json!([]), json!({ "minecraft": "1.21.1", "forge": "1", "neoforge": "2" })).is_none());
        assert!(plan(json!([]), json!({ "minecraft": "1.21.1", "liteloader": "1" })).is_none());
        assert!(plan(json!([]), json!({ "forge": "1" })).is_none());
    }

    #[test]
    fn unpacks_own_files_with_the_player_ones_on_top() {
        let (dir, path) = archive(&[("client-overrides/options.txt", "player"), ("overrides/options.txt", "all"), ("overrides/config/a.toml", "a"), ("server-overrides/b.txt", "b"), (INDEX_NAME, "{}")]);
        let content = dir.join("content");
        unpack(&path, &content).unwrap();
        assert_eq!(fs::read_to_string(content.join("options.txt")).unwrap(), "player");
        assert!(content.join("config").join("a.toml").exists() && !content.join("b.txt").exists());
        assert_eq!(read(&path, &content).err(), Some(Failure::PackBroken));
        fs::remove_dir_all(dir).unwrap();
        let (dir, path) = archive(&[("overrides/../../evil.txt", "x")]);
        assert_eq!(unpack(&path, &dir.join("content")), Err(Failure::PackBroken));
        fs::remove_dir_all(dir).unwrap();
    }
}