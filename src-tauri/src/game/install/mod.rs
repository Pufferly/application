pub mod download;
mod java;
mod loaders;
pub mod rules;
mod unpack;
pub mod version;

use super::activities::Activity;
use super::failure::Failure;
use super::folders::Folders;
use crate::instances::Instance;
use rules::OS;
use std::path::PathBuf;
use tauri::async_runtime::spawn_blocking;
use version::VersionDetails;

pub struct Installed {
    pub details: VersionDetails,
    pub java: PathBuf,
    pub game_assets: PathBuf
}

pub async fn install(folders: &Folders, instance: &Instance, show: impl Fn(Activity)) -> Result<Installed, Failure> {
    let version = instance.minecraft_version.as_str();
    let (details, addition) = tokio::try_join!(version::load(folders, version), loaders::load(folders, instance))?;
    let (details, forge) = match addition {
        Some(addition) => (details.with_loader(addition.details), addition.forge),
        None => (details, None)
    };
    let assets_dir = folders.assets();
    let (assets, java) = tokio::try_join!(details.load_assets(&assets_dir), java::load(folders, &details))?;
    let mut files = details.files(folders, version, &assets);
    files.extend(java.files);
    files.extend(forge.iter().flat_map(|forge| forge.files()));
    let missing = download::missing(download::without_repeats(files)).await;
    if !missing.is_empty() {
        download::all(&missing, |done, total| show(Activity::Downloading { done, total })).await?;
    }
    if let Some(archive) = java.archive {
        spawn_blocking(move || archive.unpack()).await.map_err(|_| Failure::NotSaved)??;
    }
    if let Some(forge) = &forge {
        show(Activity::Installing);
        forge.build(&folders.building(), version, &folders.client(version), &java.executable).await?;
    }
    let libraries = folders.libraries();
    let native_jars: Vec<_> = details.used_libraries().filter_map(|library| library.natives(OS, &libraries)).map(|file| file.path).collect();
    let (natives, index, instance) = (folders.natives(version), details.asset_index.id.clone(), folders.instance(instance.id));
    let unpacking = spawn_blocking(move || {
        unpack::natives(&native_jars, &natives)?;
        unpack::assets(&assets, &assets_dir, &index, &instance)
    });
    let game_assets = unpacking.await.map_err(|_| Failure::NotSaved)??;
    Ok(Installed { details, java: java.executable, game_assets })
}