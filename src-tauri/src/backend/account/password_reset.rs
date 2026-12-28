use crate::backend::api::{self, ApiError};
use serde::{Deserialize, Serialize};
use serde_json::json;

#[derive(Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct StartedReset {
    reset_token: String
}

#[tauri::command]
pub async fn start_password_reset(email: String) -> Result<StartedReset, ApiError> {
    api::post("auth/password-reset", json!({ "email": email })).await
}

#[tauri::command]
pub async fn resend_password_reset(reset_token: String) -> Result<(), ApiError> {
    api::tell("auth/password-reset/resend", json!({ "resetToken": reset_token })).await
}

#[tauri::command]
pub async fn verify_password_reset(reset_token: String, code: String) -> Result<(), ApiError> {
    api::tell("auth/password-reset/verify", json!({ "resetToken": reset_token, "code": code })).await
}

#[tauri::command]
pub async fn complete_password_reset(reset_token: String, password: String) -> Result<(), ApiError> {
    api::tell("auth/password-reset/complete", json!({ "resetToken": reset_token, "password": password })).await
}

#[tauri::command]
pub async fn cancel_password_reset(reset_token: String) -> Result<(), ApiError> {
    api::tell("auth/password-reset/cancel", json!({ "resetToken": reset_token })).await
}