use super::storage::launcher::install_id;
use crate::backend;
use std::time::Duration;
use tauri::utils::config::BundleType;
use tauri::utils::platform::bundle_type;
use tauri::{AppHandle, Manager};
use tauri_plugin_updater::{Result, Update, UpdaterExt};

const CHECK_TIMEOUT: Duration = Duration::from_secs(8);
const SILENCE_TIMEOUT: Duration = Duration::from_secs(20);

pub struct FoundUpdate {
    update: Update,
    pub is_required: bool
}

fn test_key() -> Option<String> {
    if cfg!(debug_assertions) { std::env::var("PUFFERLY_UPDATE_KEY").ok() } else { None }
}

fn can_update_itself() -> bool {
    matches!(bundle_type(), Some(BundleType::Nsis | BundleType::App | BundleType::AppImage))
}

fn endpoint(app: &AppHandle) -> String {
    let install_id = app.path().app_data_dir().map(|dir| install_id::read_or_create(&dir)).unwrap_or_default();
    let query = "target={{target}}-{{arch}}&version={{current_version}}";
    format!("{}/api/v1/releases/update?{query}&installId={install_id}", backend::url())
}

pub async fn find(app: &AppHandle) -> Result<Option<FoundUpdate>> {
    let test_key = test_key();
    if test_key.is_none() && !can_update_itself() {
        return Ok(None);
    }
    let mut builder = app
        .updater_builder()
        .endpoints(vec![endpoint(app).parse()?])?
        .timeout(CHECK_TIMEOUT)
        .configure_client(|client| client.read_timeout(SILENCE_TIMEOUT));
    if let Some(key) = test_key {
        builder = builder.pubkey(key);
    }
    let Some(mut update) = builder.build()?.check().await? else { return Ok(None) };
    update.timeout = None;
    let is_required = update.raw_json["isRequired"].as_bool().unwrap_or(false);
    Ok(Some(FoundUpdate { update, is_required }))
}

impl FoundUpdate {
    pub fn version(&self) -> &str {
        &self.update.version
    }

    pub async fn download(&self, mut on_progress: impl FnMut(u64, Option<u64>)) -> Result<Vec<u8>> {
        let mut done = 0;
        self.update
            .download(
                |size, total| {
                    done += size as u64;
                    on_progress(done, total);
                },
                || {}
            )
            .await
    }

    pub fn install(&self, package: &[u8]) -> Result<()> {
        self.update.install(package)
    }
}