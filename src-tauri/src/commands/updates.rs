use crate::application::updates;
use crate::backend::api::ApiError;
use crate::game::activities::Activities;
use tauri::{AppHandle, State};

#[tauri::command]
pub async fn find_update(app: AppHandle) -> Result<Option<String>, ApiError> {
    let found = updates::find(&app).await.map_err(|_| ApiError::local("not-checked"))?;
    Ok(found.map(|update| update.version().into()))
}

#[tauri::command]
pub fn restart_to_update(app: AppHandle, activities: State<'_, Activities>) -> Result<(), ApiError> {
    if activities.is_any_busy() {
        return Err(ApiError::local("game-running"));
    }
    app.request_restart();
    Ok(())
}