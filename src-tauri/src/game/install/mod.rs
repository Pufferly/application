mod download;
mod java;
pub mod rules;
mod unpack;
pub mod version;

use super::failure::Failure;
use super::folders::Folders;
use rules::OS;
use std::path::PathBuf;
use tauri::async_runtime::spawn_blocking;
use version::VersionDetails;

pub struct Installed {
    pub details: VersionDetails,
    pub java: PathBuf,
    pub game_assets: PathBuf
}

pub async fn install(folders: &Folders, version: &str, instance: PathBuf, show: impl Fn(u64, u64)) -> Result<Installed, Failure> {
    let details = version::load(folders, version).await?;
    let assets_dir = folders.assets();
    let (assets, java) = tokio::try_join!(details.load_assets(&assets_dir), java::load(folders, &details))?;
    let mut files = details.files(folders, version, &assets);
    files.extend(java.files);
    let missing = download::missing(files).await;
    if !missing.is_empty() {
        download::all(&missing, show).await?;
    }
    let libraries = folders.libraries();
    let native_jars: Vec<_> = details.used_libraries().filter_map(|library| library.natives(OS, &libraries)).map(|file| file.path).collect();
    let (natives, index) = (folders.natives(version), details.asset_index.id.clone());
    let unpacking = spawn_blocking(move || {
        unpack::natives(&native_jars, &natives)?;
        unpack::assets(&assets, &assets_dir, &index, &instance)
    });
    let game_assets = unpacking.await.map_err(|_| Failure::NotSaved)??;
    Ok(Installed { details, java: java.executable, game_assets })
}