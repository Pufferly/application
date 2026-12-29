use super::api::{self, ApiError};
use crate::application::ui::windows;
use serde::{Deserialize, Serialize};
use serde_json::json;
use tauri::{AppHandle, Emitter};
use tauri_plugin_opener::OpenerExt;

const LOCAL_URL: &str = "http://localhost:5190";
const PUBLIC_URL: &str = "https://panel.pufferly.net";
const QUESTION_EVENT: &str = "panel:question";

#[derive(Clone, Deserialize, Serialize)]
pub struct Question {
    id: String,
    code: String,
    browser: String
}

#[derive(Deserialize)]
struct Link {
    link: String
}

async fn link(app: &AppHandle) -> Result<String, ApiError> {
    let Link { link } = api::player(app).await?.post("me/panel-sign-in", json!({})).await?;
    Ok(link)
}

pub fn ask(app: &AppHandle, question: Question) {
    let _ = app.emit_to(windows::MAIN, QUESTION_EVENT, question);
    windows::show(app, windows::MAIN);
}

#[tauri::command]
pub async fn open_panel(app: AppHandle) {
    let url = if super::url() == super::PUBLIC_URL { PUBLIC_URL } else { LOCAL_URL };
    let link = link(&app).await.unwrap_or_default();
    let _ = app.opener().open_url(format!("{url}/#launcher={link}"), None::<&str>);
}

#[tauri::command]
pub async fn answer_panel(app: AppHandle, id: String, is_allowed: bool) -> Result<(), ApiError> {
    api::player(&app).await?.tell("me/panel-sign-in/answer", json!({ "id": id, "isAllowed": is_allowed })).await
}