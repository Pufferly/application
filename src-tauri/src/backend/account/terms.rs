use super::{Account, confirm, show_terms};
use crate::backend::api::{Api, ApiError};
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use std::collections::HashMap;
use tauri::{AppHandle, State};

const OUTDATED: &str = "terms-outdated";

#[derive(Clone, Deserialize, Serialize)]
struct Change {
    title: HashMap<String, String>,
    text: HashMap<String, String>
}

#[derive(Clone, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Terms {
    version: String,
    is_in_force: bool,
    changes: Vec<Change>
}

#[tauri::command]
pub async fn accept_terms(app: AppHandle, account: State<'_, Account>, version: String) -> Result<(), ApiError> {
    let token = account.token().await?;
    let answer = Api::signed(token.clone()).post::<Value>("me/terms", json!({ "version": version })).await;
    match answer {
        Ok(_) => show_terms(&app, &token, None),
        Err(error) if error.code == OUTDATED => confirm(app, token).await,
        Err(error) => return Err(error)
    }
    Ok(())
}