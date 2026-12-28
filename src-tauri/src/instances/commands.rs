use super::cover::{COVERS_DIR, covers_of, put_cover};
use super::instance::{Instance, NewInstance, newest_first, replace};
use crate::application::storage::images::SavedImages;
use crate::application::storage::saved::Saved;
use crate::backend::account::Account;
use crate::backend::api::ApiError;
use crate::game::activities::Activities;
use crate::game::folders::Folders;
use std::collections::HashMap;
use std::fs;
use std::time::{SystemTime, UNIX_EPOCH};
use tauri::{AppHandle, State};
use uuid::Uuid;

const INSTANCES: Saved<HashMap<String, Vec<Instance>>> = Saved::file("instances.json");

pub fn now() -> u64 {
    SystemTime::now().duration_since(UNIX_EPOCH).map_or(0, |time| time.as_millis() as u64)
}

pub fn find(app: &AppHandle, player: &str, id: Uuid) -> Option<Instance> {
    INSTANCES.read(app)?.remove(player)?.into_iter().find(|instance| instance.id == id)
}

pub fn change(app: &AppHandle, player: &str, id: Uuid, change: impl FnOnce(&mut Instance)) -> Option<Instance> {
    let changed = INSTANCES.change(app, |players| {
        let instance = players.get_mut(player)?.iter_mut().find(|instance| instance.id == id)?;
        change(instance);
        Some(instance.clone())
    });
    changed.ok().flatten()
}

pub fn add(app: &AppHandle, player: &str, instance: &Instance, cover: Option<&str>) -> Result<(), ApiError> {
    let covers = covers_of(app, cover)?;
    put_cover(&covers, instance.id, cover).map_err(|_| ApiError::local("not-saved"))?;
    let saved = INSTANCES.change(app, |players| players.entry(player.into()).or_default().push(instance.clone()));
    saved.inspect_err(|_| covers.remove(instance.id)).map_err(|_| ApiError::local("not-saved"))
}

#[tauri::command(async)]
pub fn get_instances(app: AppHandle, account: State<'_, Account>) -> Vec<Instance> {
    let own = account.profile_id().and_then(|player| INSTANCES.read(&app)?.remove(&player));
    newest_first(own.unwrap_or_default())
}

#[tauri::command(async)]
pub fn get_instance_cover(app: AppHandle, id: Uuid) -> Option<String> {
    SavedImages::of(&app, COVERS_DIR)?.read(id)
}

#[tauri::command(async)]
pub fn create_instance(app: AppHandle, account: State<'_, Account>, instance: NewInstance, cover: Option<String>) -> Result<Instance, ApiError> {
    let player = account.profile_id().ok_or_else(|| ApiError::local("unauthorized"))?;
    let instance = instance.create(Uuid::new_v4(), cover.is_some(), now()).ok_or_else(|| ApiError::local("invalid-input"))?;
    add(&app, &player, &instance, cover.as_deref())?;
    Ok(instance)
}

#[tauri::command(async)]
pub fn update_instance(app: AppHandle, account: State<'_, Account>, id: Uuid, instance: NewInstance, cover: Option<String>) -> Result<Instance, ApiError> {
    let player = account.profile_id().ok_or_else(|| ApiError::local("unauthorized"))?;
    let next = instance.create(id, cover.is_some(), now()).ok_or_else(|| ApiError::local("invalid-input"))?;
    let is_own = INSTANCES.read(&app).and_then(|mut players| players.remove(&player)).is_some_and(|own| own.iter().any(|instance| instance.id == id));
    if !is_own {
        return Err(ApiError::local("not-found"));
    }
    let covers = covers_of(&app, cover.as_deref())?;
    let previous = covers.read(id);
    put_cover(&covers, id, cover.as_deref()).map_err(|_| ApiError::local("not-saved"))?;
    let saved = INSTANCES.change(&app, |players| replace(players.get_mut(&player)?, next));
    saved.ok().flatten().ok_or_else(|| {
        let _ = put_cover(&covers, id, previous.as_deref());
        ApiError::local("not-saved")
    })
}

#[tauri::command(async)]
pub fn delete_instance(app: AppHandle, account: State<'_, Account>, activities: State<'_, Activities>, id: Uuid) -> Result<(), ApiError> {
    if activities.is_busy(id) {
        return Err(ApiError::local("game-running"));
    }
    let player = account.profile_id().ok_or_else(|| ApiError::local("unauthorized"))?;
    let deleted = INSTANCES.change(&app, |players| {
        let own = players.entry(player).or_default();
        let count = own.len();
        own.retain(|instance| instance.id != id);
        own.len() < count
    });
    let is_deleted = deleted.map_err(|_| ApiError::local("not-saved"))?;
    if !is_deleted {
        return Ok(());
    }
    if let Some(covers) = SavedImages::of(&app, COVERS_DIR) {
        covers.remove(id);
    }
    if let Some(folders) = Folders::of(&app) {
        let _ = fs::remove_dir_all(folders.instance(id));
    }
    Ok(())
}