use crate::backend::account::{self, SignedIn};
use crate::backend::api::{ApiError, GUEST};
use serde::{Deserialize, Serialize};
use serde_json::json;
use tauri::AppHandle;

#[derive(Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct NewAccount {
    email: String,
    nickname: String,
    password: String,
    birth_date: String,
    locale: String,
    terms_version: String
}

#[derive(Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct StartedSignUp {
    pending_token: String
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct NicknameAnswer {
    is_available: bool
}

#[derive(Deserialize)]
struct Legal {
    version: String
}

fn is_nickname(text: &str) -> bool {
    text.chars().all(|char| char.is_ascii_alphanumeric() || "_".contains(char))
}

#[tauri::command]
pub async fn get_terms_version() -> Result<String, ApiError> {
    Ok(GUEST.get::<Legal>("legal").await?.version)
}

#[tauri::command]
pub async fn is_nickname_taken(nickname: String) -> Result<bool, ApiError> {
    if !is_nickname(&nickname) {
        return Ok(false);
    }
    let answer = GUEST.get::<NicknameAnswer>(&format!("auth/sign-up/nickname/{nickname}")).await?;
    Ok(!answer.is_available)
}

#[tauri::command]
pub async fn start_sign_up(account: NewAccount) -> Result<StartedSignUp, ApiError> {
    GUEST.post("auth/sign-up", json!(account)).await
}

#[tauri::command]
pub async fn resend_sign_up(pending_token: String) -> Result<(), ApiError> {
    GUEST.tell("auth/sign-up/resend", json!({ "pendingToken": pending_token })).await
}

#[tauri::command]
pub async fn verify_sign_up(app: AppHandle, pending_token: String, code: String) -> Result<(), ApiError> {
    let body = json!({ "pendingToken": pending_token, "code": code, "device": account::device() });
    let SignedIn { token } = GUEST.post("auth/sign-up/verify", body).await?;
    account::open(&app, token).await.map_err(|_| ApiError::local("account-created"))
}

#[tauri::command]
pub async fn cancel_sign_up(pending_token: String) -> Result<(), ApiError> {
    GUEST.tell("auth/sign-up/cancel", json!({ "pendingToken": pending_token })).await
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn asks_the_server_only_about_possible_nicknames() {
        assert!(is_nickname("_Builder42"));
        assert!(!is_nickname("../me"));
        assert!(!is_nickname("Будівник"));
    }
}