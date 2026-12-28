mod builder;
mod installer;
mod profile;

use super::maven::{described, path_of};
use crate::game::failure::Failure;
use crate::game::folders::inside;
use crate::game::install::download::{self, GameFile, has_size};
use crate::minecraft::client::hash_of;
use crate::minecraft::loaders::Loader;
use futures_util::future::try_join_all;
use installer::Installer;
use profile::{NewProfile, OldProfile, Profile};
use serde_json::{Value, json};
use std::collections::HashMap;
use std::fs;
use std::path::{Path, PathBuf};

const FORGE_URL: &str = "https://maven.minecraftforge.net/net/minecraftforge/forge";
const NEOFORGE_URL: &str = "https://maven.neoforged.net/releases/net/neoforged";
const FIRST_NEOFORGE_MINECRAFT: &str = "1.20.1";

type Made = HashMap<String, u64>;

pub struct Forge {
    installer: Installer,
    profile: NewProfile,
    libraries: PathBuf,
    record: PathBuf,
    made: Made
}

fn installer_url(loader: Loader, minecraft: &str, version: &str) -> String {
    match loader {
        Loader::NeoForge if minecraft != FIRST_NEOFORGE_MINECRAFT => format!("{NEOFORGE_URL}/neoforge/{version}/neoforge-{version}-installer.jar"),
        Loader::NeoForge => format!("{NEOFORGE_URL}/forge/{minecraft}-{version}/forge-{minecraft}-{version}-installer.jar"),
        _ => format!("{FORGE_URL}/{minecraft}-{version}/forge-{minecraft}-{version}-installer.jar")
    }
}

pub fn is_built(record: &Path, libraries: &Path) -> bool {
    let made: Option<Made> = fs::read(record).ok().and_then(|content| serde_json::from_slice(&content).ok());
    made.is_some_and(|made| made.iter().all(|(path, size)| inside(libraries, path).is_some_and(|path| has_size(&path, *size))))
}

fn put(content: &[u8], path: &str, libraries: &Path, made: &mut Made) -> Result<(), Failure> {
    let file = inside(libraries, path).ok_or(Failure::LoaderFailed)?;
    let size = content.len() as u64;
    if !has_size(&file, size) {
        download::write(&file, content, false)?;
    }
    made.insert(path.into(), size);
    Ok(())
}

async fn old_details(profile: OldProfile, installer: &Installer, libraries: &Path, made: &mut Made) -> Result<Value, Failure> {
    let OldProfile { install, version_info: version } = profile;
    let content = installer.read(&install.file_path).ok_or(Failure::LoaderFailed)?;
    let path = path_of(&install.path).ok_or(Failure::LoaderFailed)?;
    put(&content, &path, libraries, made)?;
    let own = described(&install.path, &path, "", &hash_of(&content), content.len() as u64);
    let others = version.libraries.iter().filter(|library| library.is_for_client() && library.source.name != install.path);
    let others = try_join_all(others.map(|library| library.source.describe(libraries))).await?;
    let all: Vec<_> = [own].into_iter().chain(others).collect();
    Ok(json!({ "mainClass": version.main_class, "minecraftArguments": version.minecraft_arguments, "libraries": all }))
}

fn new_details(profile: &NewProfile, installer: &Installer, libraries: &Path, made: &mut Made) -> Result<Value, Failure> {
    let content = installer.read(&profile.json).ok_or(Failure::LoaderFailed)?;
    let details: Value = serde_json::from_slice(&content).map_err(|_| Failure::LoaderFailed)?;
    let own = details["libraries"].as_array().into_iter().flatten().filter_map(|library| library["downloads"]["artifact"]["path"].as_str());
    let needed = profile.libraries.iter().filter_map(|library| library.path());
    for path in own.chain(needed) {
        if let Some(content) = installer.read(&format!("maven/{path}")) {
            put(&content, path, libraries, made)?;
        }
    }
    Ok(details)
}

pub async fn load(loader: Loader, minecraft: &str, version: &str, path: PathBuf, record: PathBuf, libraries: PathBuf) -> Result<(Value, Forge), Failure> {
    let url = installer_url(loader, minecraft, version);
    let sha1 = download::sha1_of(&url).await?;
    download::small(&url, &sha1, &path).await?;
    let installer = Installer { path };
    let profile = installer.read("install_profile.json").ok_or(Failure::LoaderFailed)?;
    let mut made = Made::new();
    let (details, profile) = match serde_json::from_slice(&profile).map_err(|_| Failure::LoaderFailed)? {
        Profile::Old(profile) => (old_details(profile, &installer, &libraries, &mut made).await?, NewProfile::default()),
        Profile::New(profile) => (new_details(&profile, &installer, &libraries, &mut made)?, profile)
    };
    Ok((details, Forge { installer, profile, libraries, record, made }))
}

impl Forge {
    pub fn files(&self) -> Vec<GameFile> {
        self.profile.libraries.iter().filter_map(|library| library.jar(&self.libraries)).collect()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn knows_where_the_installer_lies() {
        assert!(installer_url(Loader::Forge, "1.7.10", "10.13.4.1614-1.7.10").ends_with("/1.7.10-10.13.4.1614-1.7.10/forge-1.7.10-10.13.4.1614-1.7.10-installer.jar"));
        assert!(installer_url(Loader::NeoForge, "1.21.1", "21.1.269").ends_with("/neoforge/21.1.269/neoforge-21.1.269-installer.jar"));
        assert!(installer_url(Loader::NeoForge, "1.20.1", "47.1.106").ends_with("/forge/1.20.1-47.1.106/forge-1.20.1-47.1.106-installer.jar"));
    }

    #[test]
    fn is_built_only_while_every_file_is_there() {
        let dir = std::env::temp_dir().join(format!("pufferly-{}", uuid::Uuid::new_v4()));
        let (record, mut made) = (dir.join("files.json"), Made::new());
        put(b"abc", "a/b.jar", &dir, &mut made).unwrap();
        assert!(!is_built(&record, &dir));
        fs::write(&record, json!(made).to_string()).unwrap();
        assert!(is_built(&record, &dir));
        fs::write(dir.join("a").join("b.jar"), "ab").unwrap();
        assert!(!is_built(&record, &dir));
        fs::remove_dir_all(dir).unwrap();
    }
}