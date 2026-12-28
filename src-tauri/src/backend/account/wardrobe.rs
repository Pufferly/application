use super::{Account, STATE_EVENT, Worn};
use crate::application::discord;
use crate::application::storage::player::profile::PROFILE;
use crate::application::storage::player::skin as saved_skin;
use crate::application::ui::windows;
use crate::backend::api::{self, ApiError, GUEST};
use crate::microsoft::skin::{self, Model};
use serde::{Deserialize, Serialize};
use serde_json::json;
use tauri::{AppHandle, Emitter, Manager};
use tokio::time::Instant;

#[derive(Deserialize, Serialize)]
pub struct Variant {
    id: String,
    model: Model
}

#[derive(Deserialize, Serialize)]
pub struct GameSkin {
    name: String,
    variants: Vec<Variant>
}

#[derive(Deserialize, Serialize)]
pub struct Section {
    title: Option<String>,
    skins: Vec<GameSkin>
}

#[tauri::command]
pub async fn get_game_skins() -> Result<Vec<Section>, ApiError> {
    GUEST.get("skins").await
}

#[tauri::command]
pub async fn wear_skin(app: AppHandle, id: String, model: Model) -> Result<(), ApiError> {
    let account = app.state::<Account>();
    let Some(mut profile) = account.profile() else { return Err(ApiError::local("unauthorized")) };
    let image = skin::download(&id).await?;
    match &profile.minecraft_uuid {
        Some(uuid) => skin::wear(&app, uuid, image.clone(), model).await?,
        None => {
            api::player(&app).await?.put("me/skin", json!({ "id": id })).await?;
            profile.default_skin = Some(id.clone());
        }
    }
    let mut state = account.state();
    if state.profile.as_ref().is_none_or(|current| current.id != profile.id) {
        return Ok(());
    }
    PROFILE.save(&app, &profile);
    saved_skin::save(&app, Some(&image));
    state.profile = Some(profile);
    state.worn = Worn {
        skin: skin::to_page(&image),
        skin_id: Some(id),
        skin_model: Some(model),
        changed_at: Some(Instant::now())
    };
    let _ = app.emit_to(windows::MAIN, STATE_EVENT, state.clone());
    discord::refresh(&app);
    Ok(())
}