use super::{Account, STATE_EVENT, Worn};
use crate::application::discord;
use crate::application::storage::player::profile::{PROFILE, Profile};
use crate::application::storage::player::skin as saved_skin;
use crate::application::ui::windows;
use crate::backend::api::{self, Api, ApiError, GUEST};
use crate::microsoft::skin::{self, Model, Skin};
use crate::microsoft::{minecraft, session};
use reqwest::Method;
use serde::{Deserialize, Serialize};
use serde_json::json;
use tauri::{AppHandle, Emitter, Manager};
use tokio::time::Instant;
use uuid::Uuid;

pub const LARGEST_FILE: usize = 1_000_000;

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

#[derive(Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct OwnSkin {
    id: String,
    hash: String,
    texture_id: Option<String>,
    model: Model,
    image: String
}

#[derive(Deserialize, Serialize)]
pub struct OwnSkins {
    limit: usize,
    skins: Vec<OwnSkin>
}

pub async fn worn_by(profile: &Profile) -> Result<(Skin, Vec<u8>), ApiError> {
    if let Some(hash) = profile.skin_hash.as_ref().filter(|_| profile.is_in_own_skin()) {
        let image = GUEST.bytes(&format!("skins/images/{hash}")).await?;
        return Ok((Skin { id: hash.clone(), model: profile.skin_model }, image));
    }
    let skin = skin::worn(profile.minecraft_uuid.as_deref(), profile.default_skin.as_deref(), profile.game_id()).await?;
    let image = skin::download(&skin.id).await?;
    Ok((skin, image))
}

async fn is_standard(id: &str) -> Result<bool, ApiError> {
    let sections = get_game_skins().await?;
    Ok(sections.iter().flat_map(|section| &section.skins).flat_map(|skin| &skin.variants).any(|variant| variant.id == id))
}

async fn keep(api: &Api, Skin { id, model }: Skin) -> Result<(), ApiError> {
    let OwnSkins { skins, .. } = api.get("me/skins").await?;
    if skins.iter().any(|skin| skin.texture_id.as_ref() == Some(&id)) || is_standard(&id).await? {
        return Ok(());
    }
    let image = skin::download(&id).await?;
    let path = format!("me/skins?model={}&textureId={id}", model.unwrap_or(Model::Classic).name());
    api.upload::<OwnSkin>(&path, image).await.map(|_| ())
}

async fn keep_shown(app: &AppHandle, api: &Api) {
    let account = app.state::<Account>();
    let shown = {
        let state = account.state();
        let is_minecraft = state.profile.as_ref().is_some_and(|profile| profile.minecraft_uuid.is_some());
        let id = state.worn.skin_id.clone().filter(|_| is_minecraft && !state.worn.is_kept);
        id.map(|id| Skin { id, model: state.worn.skin_model })
    };
    let Some(skin) = shown else { return };
    let id = skin.id.clone();
    if keep(api, skin).await.is_ok() {
        let mut state = account.state();
        state.worn.is_kept |= state.worn.skin_id.as_ref() == Some(&id);
    }
}

async fn wear_in_minecraft(app: &AppHandle, api: &Api, uuid: &str, image: Vec<u8>, model: Model) -> Result<Option<String>, ApiError> {
    let Some(session) = session::open(app, uuid).await? else {
        return Err(ApiError::local("microsoft-signed-out"));
    };
    let is_first_change = app.state::<Account>().state().worn.changed_at.is_none();
    if is_first_change && let Some(skin) = minecraft::player(&session.token).await?.worn() {
        keep(api, skin).await?;
    }
    let worn = minecraft::wear_skin(&session.token, image, model).await?.map(|skin| skin.id);
    if let Some(texture_id) = &worn {
        let _ = api.put("me/minecraft-skin", json!({ "textureId": texture_id })).await;
    }
    Ok(worn)
}

fn show_worn(app: &AppHandle, profile: Profile, image: &[u8], id: String, model: Model) {
    let account = app.state::<Account>();
    let mut state = account.state();
    if state.profile.as_ref().is_none_or(|current| current.id != profile.id) {
        return;
    }
    PROFILE.save(app, &profile);
    saved_skin::save(app, Some(image));
    state.profile = Some(profile);
    state.worn = Worn {
        skin: skin::to_page(image),
        skin_id: Some(id),
        skin_model: Some(model),
        changed_at: Some(Instant::now()),
        is_kept: true
    };
    let _ = app.emit_to(windows::MAIN, STATE_EVENT, state.clone());
    discord::refresh(app);
}

pub fn signed_in(app: &AppHandle) -> Result<Profile, ApiError> {
    app.state::<Account>().profile().ok_or_else(|| ApiError::local("unauthorized"))
}

#[tauri::command]
pub async fn wear_skin(app: AppHandle, id: String, model: Model) -> Result<(), ApiError> {
    let mut profile = signed_in(&app)?;
    let api = api::player(&app).await?;
    let image = skin::download(&id).await?;
    let worn = match &profile.minecraft_uuid {
        Some(uuid) => wear_in_minecraft(&app, &api, uuid, image.clone(), model).await?,
        None => {
            api.put("me/skin", json!({ "id": id })).await?;
            profile = Profile { default_skin: Some(id.clone()), skin_hash: None, skin_model: None, ..profile };
            None
        }
    };
    show_worn(&app, profile, &image, worn.unwrap_or(id), model);
    Ok(())
}

#[tauri::command]
pub async fn get_own_skins(app: AppHandle) -> Result<OwnSkins, ApiError> {
    let api = api::player(&app).await?;
    keep_shown(&app, &api).await;
    api.get("me/skins").await
}

#[tauri::command]
pub async fn wear_own_skin(app: AppHandle, id: Uuid) -> Result<Option<String>, ApiError> {
    let mut profile = signed_in(&app)?;
    let api = api::player(&app).await?;
    let id = id.to_string();
    let OwnSkins { skins, .. } = api.get("me/skins").await?;
    let own = skins.into_iter().find(|skin| skin.id == id).ok_or_else(|| ApiError::local("not-found"))?;
    let image = skin::from_page(&own.image).ok_or_else(|| ApiError::local("skin-broken"))?;
    let worn = match &profile.minecraft_uuid {
        Some(uuid) => wear_in_minecraft(&app, &api, uuid, image.clone(), own.model).await?,
        None => {
            api.put("me/skin", json!({ "id": id })).await?;
            profile = Profile { default_skin: None, skin_hash: Some(own.hash.clone()), skin_model: Some(own.model), ..profile };
            None
        }
    };
    if worn.is_some() && worn != own.texture_id {
        let _ = api.patch(&format!("me/skins/{id}"), json!({ "textureId": worn })).await;
    }
    show_worn(&app, profile, &image, worn.clone().unwrap_or(own.hash), own.model);
    Ok(worn)
}

#[tauri::command]
pub async fn add_skin(app: AppHandle, image: String, model: Model) -> Result<OwnSkin, ApiError> {
    let image = skin::from_page(&image).filter(|image| image.len() <= LARGEST_FILE).ok_or_else(|| ApiError::local("skin-broken"))?;
    api::player(&app).await?.upload(&format!("me/skins?model={}", model.name()), image).await
}

#[tauri::command]
pub async fn change_skin_arms(app: AppHandle, id: Uuid, model: Model) -> Result<(), ApiError> {
    api::player(&app).await?.patch(&format!("me/skins/{id}"), json!({ "model": model })).await
}

#[tauri::command]
pub async fn delete_skin(app: AppHandle, id: Uuid) -> Result<(), ApiError> {
    api::player(&app).await?.change(Method::DELETE, &format!("me/skins/{id}")).await
}