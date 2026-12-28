use super::wardrobe::{LARGEST_FILE, signed_in};
use crate::backend::api::{self, ApiError};
use crate::microsoft::session::Session;
use crate::microsoft::{minecraft, session, skin};
use reqwest::Method;
use serde::{Deserialize, Serialize};
use serde_json::json;
use tauri::AppHandle;
use uuid::Uuid;

#[derive(Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Cape {
    id: String,
    name: Option<String>,
    image: String,
    is_worn: bool
}

#[derive(Deserialize, Serialize)]
pub struct Capes {
    limit: Option<usize>,
    capes: Vec<Cape>
}

async fn minecraft_session(app: &AppHandle, uuid: &str) -> Result<Session, ApiError> {
    session::open(app, uuid).await?.ok_or_else(|| ApiError::local("microsoft-signed-out"))
}

#[tauri::command]
pub async fn get_capes(app: AppHandle) -> Result<Capes, ApiError> {
    let Some(uuid) = signed_in(&app)?.minecraft_uuid else {
        return api::player(&app).await?.get("me/capes").await;
    };
    let session = minecraft_session(&app, &uuid).await?;
    let shown = |cape: minecraft::Cape| Cape { id: cape.id, name: cape.name, image: cape.url, is_worn: cape.is_worn };
    let capes = minecraft::player(&session.token).await?.capes().into_iter().map(shown).collect();
    Ok(Capes { limit: None, capes })
}

#[tauri::command]
pub async fn wear_cape(app: AppHandle, id: Option<Uuid>) -> Result<(), ApiError> {
    let id = id.map(|id| id.to_string());
    match signed_in(&app)?.minecraft_uuid {
        Some(uuid) => minecraft::wear_cape(&minecraft_session(&app, &uuid).await?.token, id.as_deref()).await,
        None => api::player(&app).await?.put("me/cape", json!({ "id": id })).await
    }
}

#[tauri::command]
pub async fn add_cape(app: AppHandle, image: String) -> Result<Cape, ApiError> {
    let image = skin::from_page(&image).filter(|image| image.len() <= LARGEST_FILE).ok_or_else(|| ApiError::local("cape-broken"))?;
    api::player(&app).await?.upload("me/capes", image).await
}

#[tauri::command]
pub async fn delete_cape(app: AppHandle, id: Uuid) -> Result<(), ApiError> {
    api::player(&app).await?.change(Method::DELETE, &format!("me/capes/{id}")).await
}