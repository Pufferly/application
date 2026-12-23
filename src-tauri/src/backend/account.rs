use super::api::{self, ApiError};
use crate::application::storage::profile::{self, Profile};
use crate::application::storage::token::{self, Secret};
use crate::application::ui::windows;
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use std::sync::{Mutex, MutexGuard, PoisonError};
use tauri::{AppHandle, Emitter, Manager, State};
use tokio::sync::watch;

const STATE_EVENT: &str = "account:state";
const LONGEST_NAME: usize = 64;

#[derive(Clone, Default, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AccountState {
    is_known: bool,
    profile: Option<Profile>,
    ended: Option<ApiError>,
    #[serde(skip)]
    is_fresh: bool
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
}

#[derive(Deserialize)]
pub struct SignedIn {
    pub token: String
}

fn show(app: &AppHandle, state: AccountState) {
    let state = AccountState { is_known: true, ..state };
    *app.state::<Account>().state() = state.clone();
    let _ = app.emit_to(windows::MAIN, STATE_EVENT, state);
}

fn show_signed_in(app: &AppHandle, profile: Profile) {
    profile::save(app, &profile);
    show(app, AccountState { profile: Some(profile), is_fresh: true, ..Default::default() });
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
    profile::remove(app);
    token::remove(app, Secret::Account).await;
    token::remove(app, Secret::Microsoft).await;
}

pub async fn confirm(app: AppHandle, token: String) {
    if app.state::<Account>().state().is_fresh {
        return;
    }
    let answer = api::get::<Profile>("me", Some(&token)).await;
    if !app.state::<Account>().has(&token) {
        return;
    }
    match answer {
        Ok(profile) => show_signed_in(&app, profile),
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
    let (token, profile) = token::read(app, Secret::Account).await.zip(profile::read(app)).unzip();
    show(app, AccountState { profile, ..Default::default() });
    app.state::<Account>().token.send_replace(token);
}

#[tauri::command]
pub fn get_account_state(account: State<Account>) -> AccountState {
    account.state().clone()
}

pub async fn open(app: &AppHandle, token: String) -> Result<(), ApiError> {
    let profile = match api::get::<Profile>("me", Some(&token)).await {
        Ok(profile) => profile,
        Err(error) => {
            let _ = api::notify("auth/sign-out", &token).await;
            return Err(error);
        }
    };
    token::save(app, Secret::Account, token.clone()).await;
    show_signed_in(app, profile);
    app.state::<Account>().token.send_replace(Some(token));
    Ok(())
}

#[tauri::command]
pub async fn sign_in(app: AppHandle, login: String, password: String) -> Result<(), ApiError> {
    let body = json!({ "login": login, "password": password, "device": device() });
    let SignedIn { token } = api::post("auth/sign-in", body).await?;
    open(&app, token).await
}

#[tauri::command]
pub async fn sign_out(app: AppHandle) {
    let token = app.state::<Account>().token.send_replace(None);
    forget(&app, None).await;
    if let Some(token) = token {
        let _ = api::notify("auth/sign-out", &token).await;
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