pub mod forge;
mod maven;
mod meta;

use super::download;
use super::version::LoaderDetails;
use crate::game::failure::Failure;
use crate::game::folders::Folders;
use crate::instances::Instance;
use crate::minecraft::loaders::{FABRIC_URL, Loader, QUILT_URL};
use forge::Forge;
use std::fs;

pub struct Addition {
    pub details: LoaderDetails,
    pub forge: Option<Forge>
}

pub async fn load(folders: &Folders, instance: &Instance) -> Result<Option<Addition>, Failure> {
    let Some(version) = instance.loader_version.as_deref() else { return Ok(None) };
    let (loader, minecraft, libraries) = (instance.loader, instance.minecraft_version.as_str(), folders.libraries());
    let path = folders.loader(minecraft, loader, version);
    let record = path.with_extension("files.json");
    let is_forge = matches!(loader, Loader::Forge | Loader::NeoForge);
    let saved = fs::read(&path).ok().and_then(|content| serde_json::from_slice(&content).ok());
    if let Some(details) = saved.filter(|_| !is_forge || forge::is_built(&record, &libraries)) {
        return Ok(Some(Addition { details, forge: None }));
    }
    let (details, forge) = match loader {
        Loader::Vanilla => return Ok(None),
        Loader::Fabric => (meta::load(FABRIC_URL, minecraft, version, &libraries).await?, None),
        Loader::Quilt => (meta::load(QUILT_URL, minecraft, version, &libraries).await?, None),
        Loader::Forge | Loader::NeoForge => {
            let installer = path.with_extension("installer.jar");
            let (details, forge) = forge::load(loader, minecraft, version, installer, record, libraries).await?;
            (details, Some(forge))
        }
    };
    download::write(&path, details.to_string().as_bytes(), false)?;
    let details = serde_json::from_value(details).map_err(|_| Failure::LoaderFailed)?;
    Ok(Some(Addition { details, forge }))
}