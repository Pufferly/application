use super::api::{ApiError, GUEST};
use crate::application::storage::images::SavedImages;
use tauri::{AppHandle, async_runtime};
use tokio::sync::Mutex;
use uuid::Uuid;

const API_PATH: &str = "/api/v1/";

static PREPARING: Mutex<()> = Mutex::const_new(());

#[derive(Clone, Copy)]
pub struct ServerImages {
    name: &'static str
}

impl ServerImages {
    pub const fn of(name: &'static str) -> Self {
        Self { name }
    }

    pub fn id_of(self, path: &str) -> Option<Uuid> {
        path.strip_prefix(API_PATH)?.strip_prefix(self.name)?.strip_prefix("/")?.parse().ok()
    }

    pub async fn load(self, app: &AppHandle, id: Uuid) -> Result<String, ApiError> {
        let saved = SavedImages::of(app, self.name);
        if let Some(image) = saved.as_ref().and_then(|saved| saved.read(id)) {
            return Ok(image);
        }
        let image = GUEST.image(&format!("{}/{id}", self.name)).await?;
        if let Some(saved) = saved {
            let _ = saved.save(id, &image);
        }
        Ok(image)
    }

    pub async fn load_path(self, app: &AppHandle, path: &str) -> Result<String, ApiError> {
        let id = self.id_of(path).ok_or_else(|| ApiError::local("not-found"))?;
        self.load(app, id).await
    }

    pub fn prepare(self, app: &AppHandle, ids: Vec<Uuid>) {
        let app = app.clone();
        async_runtime::spawn(async move {
            let _turn = PREPARING.lock().await;
            for id in ids {
                let _ = self.load(&app, id).await;
            }
        });
    }

    pub fn keep_only(self, app: &AppHandle, ids: Vec<Uuid>) {
        if let Some(saved) = SavedImages::of(app, self.name) {
            saved.keep(&ids);
        }
        self.prepare(app, ids);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn asks_only_for_its_own_images() {
        let images = ServerImages::of("news/images");
        assert!(images.id_of("/api/v1/news/images/7f3c1b1e-54a5-4a63-9a53-0b1f6f0c9d11").is_some());
        assert!(images.id_of("/api/v1/holidays/images/7f3c1b1e-54a5-4a63-9a53-0b1f6f0c9d11").is_none());
        assert!(images.id_of("/api/v1/me").is_none() && images.id_of("/api/v1/news/images/../../me").is_none());
    }
}