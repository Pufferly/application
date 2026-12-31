use super::{Account, SignedIn, device, forget};
use crate::backend::api::{Api, ApiError, GUEST};
use crate::microsoft::sign_in;
use serde::{Deserialize, Serialize};
use serde_json::json;
use tauri::{AppHandle, State};

const DELETING: &str = "account-deleting";
const RESTORED: &str = "account-restored";

#[derive(Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Details {
    email: Option<String>,
    created_at: String
}

#[derive(Deserialize)]
struct Deletion {
    name: String,
    until: i64
}

impl From<Deletion> for ApiError {
    fn from(Deletion { name, until }: Deletion) -> Self {
        let details = [("name".into(), name.into()), ("until".into(), until.into())];
        Self { code: DELETING.into(), details: details.into_iter().collect() }
    }
}

#[tauri::command]
pub async fn get_account_details(account: State<'_, Account>) -> Result<Details, ApiError> {
    Api::signed(account.token().await?).get("me").await
}

#[tauri::command]
pub async fn delete_account(app: AppHandle, account: State<'_, Account>, proof: String) -> Result<(), ApiError> {
    let api = Api::signed(account.token().await?);
    let deletion: Deletion = api.post("me/deletion", json!({ "proof": proof })).await?;
    forget(&app, Some(deletion.into())).await;
    Ok(())
}

#[tauri::command]
pub async fn restore_account(app: AppHandle, restore_token: String) -> Result<(), ApiError> {
    let body = json!({ "restoreToken": restore_token, "device": device() });
    let SignedIn { token } = GUEST.post("auth/restore", body).await?;
    sign_in::open_restored(&app, token).await.map_err(|_| ApiError::local(RESTORED))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn tells_the_page_when_the_account_goes() {
        let error = ApiError::from(Deletion { name: "Notch".into(), until: 5 });
        let expected = json!({ "code": DELETING, "name": "Notch", "until": 5 });
        assert_eq!(serde_json::to_value(error).unwrap(), expected);
    }
}