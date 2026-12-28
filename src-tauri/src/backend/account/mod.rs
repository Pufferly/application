pub mod password_reset;
pub mod sign_up;

use super::api::{Api, ApiError, GUEST};
use crate::application::discord;
use crate::application::storage::player::profile::{PROFILE, Profile};
use crate::application::storage::player::skin as saved_skin;
use crate::application::storage::player::token::{self, Secret};
use crate::application::ui::windows;
use crate::microsoft::skin;
use reqwest::Method;
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use std::sync::{Mutex, MutexGuard, PoisonError};
use std::time::Duration;
use tauri::{AppHandle, Emitter, Manager, State, async_runtime};
use tokio::sync::watch;
use tokio::time::timeout;

const STATE_EVENT: &str = "account:state";
const LONGEST_NAME: usize = 64;
const TOKEN_LIMIT: Duration = Duration::from_secs(3);

#[derive(Clone, Default, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AccountState {
    is_known: bool,
    profile: Option<Profile>,
    skin: Option<String>,
    ended: Option<ApiError>,
    #[serde(skip)]
    is_fresh: bool
}

impl AccountState {
    fn wears(&self, profile: &Profile) -> bool {
        self.profile.as_ref().is_some_and(|current| {
            current.id == profile.id && current.minecraft_uuid == profile.minecraft_uuid
        })
    }
}

#[derive(Default)]
pub struct Account {
    state: Mutex<AccountState>,
    token: watch::Sender<Option<String>>
}

impl Account {
    fn state(&self) -> MutexGuard<'_, AccountState> {
        self.state.lock().unwrap_or_else(PoisonError::into_inner)
    }

    fn has(&self, token: &str) -> bool {
        self.token.borrow().as_deref() == Some(token)
    }

    pub fn watch_token(&self) -> watch::Receiver<Option<String>> {
        self.token.subscribe()
    }

    pub fn profile(&self) -> Option<Profile> {
        self.state().profile.clone()
    }

    pub fn profile_id(&self) -> Option<String> {
        self.state().profile.as_ref().map(|profile| profile.id.clone())
    }

    pub async fn token(&self) -> Result<String, ApiError> {
        let mut token = self.watch_token();
        let known = timeout(TOKEN_LIMIT, token.wait_for(Option::is_some)).await;
        known.ok().and_then(Result::ok).and_then(|token| token.clone()).ok_or_else(|| ApiError::local("unauthorized"))
    }
}

#[derive(Deserialize)]
pub struct SignedIn {
    pub token: String
}

fn show(app: &AppHandle, state: AccountState) {
    let state = AccountState { is_known: true, ..state };
    *app.state::<Account>().state() = state.clone();
    let _ = app.emit_to(windows::MAIN, STATE_EVENT, state);
    discord::refresh(app);
}

fn show_signed_in(app: &AppHandle, profile: Profile, is_fresh: bool) {
    PROFILE.save(app, &profile);
    let skin = {
        let account = app.state::<Account>();
        let state = account.state();
        state.skin.clone().filter(|_| state.wears(&profile))
    };
    show(app, AccountState { profile: Some(profile.clone()), skin, is_fresh, ..Default::default() });
    async_runtime::spawn(refresh_skin(app.clone(), profile));
}

async fn refresh_skin(app: AppHandle, profile: Profile) {
    let image = match &profile.minecraft_uuid {
        Some(uuid) => match skin::load(uuid).await {
            Ok(image) => image,
            Err(_) => return
        },
        None => None
    };
    let account = app.state::<Account>();
    let mut state = account.state();
    if !state.wears(&profile) {
        return;
    }
    saved_skin::save(&app, image.as_deref());
    state.skin = image.as_deref().and_then(skin::to_page);
    let _ = app.emit_to(windows::MAIN, STATE_EVENT, state.clone());
}

fn device_name(host: &str) -> String {
    let name: String = host.chars().filter(|char| !char.is_control()).take(LONGEST_NAME).collect();
    if name.trim().is_empty() { "PC".into() } else { name }
}

pub fn device() -> Value {
    json!({
        "name": device_name(&gethostname::gethostname().to_string_lossy()),
        "platform": std::env::consts::OS,
        "appVersion": env!("CARGO_PKG_VERSION")
    })
}

async fn forget(app: &AppHandle, ended: Option<ApiError>) {
    app.state::<Account>().token.send_replace(None);
    show(app, AccountState { ended, ..Default::default() });
    PROFILE.remove(app);
    saved_skin::save(app, None);
    token::remove(app, Secret::Account).await;
    token::remove(app, Secret::Microsoft).await;
}

pub async fn confirm(app: AppHandle, token: String) {
    if std::mem::take(&mut app.state::<Account>().state().is_fresh) {
        return;
    }
    let answer = Api::signed(token.clone()).get::<Profile>("me").await;
    if !app.state::<Account>().has(&token) {
        return;
    }
    match answer {
        Ok(profile) => show_signed_in(&app, profile, false),
        Err(error) if error.ends_session() => forget(&app, Some(error)).await,
        Err(_) => {}
    }
}

pub async fn end(app: AppHandle, token: String, error: ApiError) {
    if error.ends_session() && app.state::<Account>().has(&token) {
        forget(&app, Some(error)).await;
    }
}

pub async fn restore(app: &AppHandle) {
    let (token, profile) = token::read(app, Secret::Account).await.zip(PROFILE.read(app)).unzip();
    let skin = profile.as_ref().and_then(|_| saved_skin::read(app)).and_then(|image| skin::to_page(&image));
    show(app, AccountState { profile, skin, ..Default::default() });
    app.state::<Account>().token.send_replace(token);
}

#[tauri::command]
pub fn get_account_state(account: State<Account>) -> AccountState {
    account.state().clone()
}

pub async fn open(app: &AppHandle, token: String) -> Result<(), ApiError> {
    let api = Api::signed(token.clone());
    let profile = match api.get::<Profile>("me").await {
        Ok(profile) => profile,
        Err(error) => {
            let _ = api.change(Method::POST, "auth/sign-out").await;
            return Err(error);
        }
    };
    token::save(app, Secret::Account, token.clone()).await;
    show_signed_in(app, profile, true);
    app.state::<Account>().token.send_replace(Some(token));
    Ok(())
}

#[tauri::command]
pub async fn sign_in(app: AppHandle, login: String, password: String) -> Result<(), ApiError> {
    let body = json!({ "login": login, "password": password, "device": device() });
    let SignedIn { token } = GUEST.post("auth/sign-in", body).await?;
    open(&app, token).await
}

#[tauri::command]
pub async fn sign_out(app: AppHandle) {
    let token = app.state::<Account>().token.send_replace(None);
    forget(&app, None).await;
    if let Some(token) = token {
        let _ = Api::signed(token).change(Method::POST, "auth/sign-out").await;
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn names_the_computer_the_way_the_server_accepts() {
        assert_eq!(device_name("Дім\n"), "Дім");
        assert_eq!(device_name(" "), "PC");
        assert_eq!(device_name(&"x".repeat(80)).len(), LONGEST_NAME);
    }

    #[test]
    fn tells_the_page_why_the_sign_in_ended() {
        let error = serde_json::from_value(json!({ "code": "account-blocked", "until": null, "reason": "x" })).unwrap();
        let state = AccountState { ended: Some(error), ..Default::default() };
        assert_eq!(serde_json::to_value(state).unwrap()["ended"]["reason"], "x");
    }
}