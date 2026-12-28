use crate::application::ui::windows;
use crate::backend::account::Account;
use crate::backend::api::{self, ApiError};
use reqwest::Method;
use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Emitter, Manager};

const CHANGED_EVENT: &str = "friends:changed";
const PRESENCE_EVENT: &str = "friends:presence";
const LONGEST_NAME: usize = 16;

#[derive(Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Player {
    id: String,
    name: String,
    account: String,
    skin_url: Option<String>,
    role: Option<String>
}

#[derive(Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Friend {
    #[serde(flatten)]
    player: Player,
    is_online: bool
}

#[derive(Clone, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Presence {
    id: String,
    is_online: bool
}

#[derive(Deserialize, Serialize)]
pub struct FoundPlayer {
    #[serde(flatten)]
    player: Player,
    relation: String
}

#[derive(Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct FriendLists {
    is_hidden: bool,
    friends: Vec<Friend>,
    incoming: Vec<Player>,
    sent: Vec<Player>,
    blocked: Vec<Player>
}

#[derive(Clone, Copy, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum FriendChange {
    Request,
    Accept,
    RemoveRequest,
    Remove,
    Block,
    Unblock
}

impl FriendChange {
    fn request(self, id: &str) -> (Method, String) {
        match self {
            Self::Request => (Method::PUT, format!("friends/requests/{id}")),
            Self::Accept => (Method::POST, format!("friends/requests/{id}/accept")),
            Self::RemoveRequest => (Method::DELETE, format!("friends/requests/{id}")),
            Self::Remove => (Method::DELETE, format!("friends/{id}")),
            Self::Block => (Method::PUT, format!("friends/blocked/{id}")),
            Self::Unblock => (Method::DELETE, format!("friends/blocked/{id}"))
        }
    }
}

fn is_name(name: &str) -> bool {
    (1..=LONGEST_NAME).contains(&name.len()) && name.chars().all(|char| char.is_ascii_alphanumeric() || "_".contains(char))
}

fn is_id(id: &str) -> bool {
    !id.is_empty() && id.chars().all(|char| char.is_ascii_hexdigit() || "-".contains(char))
}

pub fn announce(app: &AppHandle) {
    let _ = app.emit_to(windows::MAIN, CHANGED_EVENT, ());
}

pub fn announce_presence(app: &AppHandle, presence: Presence) {
    let _ = app.emit_to(windows::MAIN, PRESENCE_EVENT, presence);
}

#[tauri::command]
pub async fn get_friends(app: AppHandle) -> Result<FriendLists, ApiError> {
    let token = app.state::<Account>().token().await?;
    api::get("friends", Some(&token)).await
}

#[tauri::command]
pub async fn find_players(app: AppHandle, name: String) -> Result<Vec<FoundPlayer>, ApiError> {
    if !is_name(&name) {
        return Ok(Vec::new());
    }
    let token = app.state::<Account>().token().await?;
    api::get(&format!("friends/search?name={name}"), Some(&token)).await
}

#[tauri::command]
pub async fn change_friends(app: AppHandle, id: String, change: FriendChange) -> Result<(), ApiError> {
    if !is_id(&id) {
        return Err(ApiError::local("not-found"));
    }
    let token = app.state::<Account>().token().await?;
    let (method, path) = change.request(&id);
    api::change(method, &path, &token).await
}

#[tauri::command]
pub async fn hide_presence(app: AppHandle, is_hidden: bool) -> Result<(), ApiError> {
    let token = app.state::<Account>().token().await?;
    let method = if is_hidden { Method::PUT } else { Method::DELETE };
    api::change(method, "friends/hidden", &token).await
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::{from_value, json, to_value};

    #[test]
    fn passes_players_to_the_page_as_the_server_sent_them() {
        let found = json!({ "id": "a1", "name": "Alex", "account": "microsoft", "skinUrl": null, "role": "moderator", "relation": "none" });
        assert_eq!(to_value(from_value::<FoundPlayer>(found.clone()).unwrap()).unwrap(), found);
    }

    #[test]
    fn knows_which_friends_are_online() {
        let friend = json!({ "id": "a1", "name": "Alex", "account": "pufferly", "skinUrl": null, "role": "user", "isOnline": true });
        let lists = json!({ "isHidden": false, "friends": [friend], "incoming": [], "sent": [], "blocked": [] });
        assert_eq!(to_value(from_value::<FriendLists>(lists.clone()).unwrap()).unwrap(), lists);
    }

    #[test]
    fn asks_only_about_names_and_players_that_can_exist() {
        assert!(is_name("Notch_1") && is_id("0f8fad5b-d9cb-469f-a165-70867728950e"));
        assert!(["", "a&b=1", "seventeen_letters"].iter().all(|name| !is_name(name)));
        assert!(["", "../me", "a/b"].iter().all(|id| !is_id(id)));
    }

    #[test]
    fn reads_changes_from_the_page() {
        let change: FriendChange = from_value(json!("remove-request")).unwrap();
        assert_eq!(change.request("a1"), (Method::DELETE, "friends/requests/a1".into()));
        assert_eq!(FriendChange::Remove.request("a1"), (Method::DELETE, "friends/a1".into()));
    }
}