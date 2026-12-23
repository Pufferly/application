use super::api::{self, ApiError};
use crate::application::storage::profile::{self, Profile};
use crate::application::storage::token;
use crate::application::ui::windows;
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use std::sync::{Mutex, MutexGuard, PoisonError};
use tauri::{AppHandle, Emitter, Manager, State};

const STATE_EVENT: &str = "account:state";
const LONGEST_NAME: usize = 64;

#[derive(Clone, Default, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AccountState {
    is_known: bool,
    profile: Option<Profile>,
    #[serde(skip)]
    token: Option<String>
}

#[derive(Default)]
pub struct Account(Mutex<AccountState>);

impl Account {
    fn state(&self) -> MutexGuard<'_, AccountState> {
        self.0.lock().unwrap_or_else(PoisonError::into_inner)
    }
}

#[derive(Deserialize)]
struct SignedIn {
    token: String
}

fn show(app: &AppHandle, signed_in: Option<(String, Profile)>) {
    let (token, profile) = signed_in.unzip();
    let state = AccountState { is_known: true, profile, token };
    *app.state::<Account>().state() = state.clone();
    let _ = app.emit_to(windows::MAIN, STATE_EVENT, state);
}

fn device_name(host: &str) -> String {
    let name: String = host.chars().filter(|char| !char.is_control()).take(LONGEST_NAME).collect();
    if name.trim().is_empty() { "PC".into() } else { name }
}

fn device() -> Value {
    json!({
        "name": device_name(&gethostname::gethostname().to_string_lossy()),
        "platform": std::env::consts::OS,
        "appVersion": env!("CARGO_PKG_VERSION")
    })
}

async fn forget(app: &AppHandle) {
    show(app, None);
    profile::remove(app);
    token::remove(app).await;
}

async fn refresh(app: AppHandle, token: String) {
    let answer = api::get::<Profile>("me", &token).await;
    if app.state::<Account>().state().token.as_ref() != Some(&token) {
        return;
    }
    match answer {
        Ok(profile) => {
            profile::save(&app, &profile);
            show(&app, Some((token, profile)));
        }
        Err(error) if error.ends_session() => forget(&app).await,
        Err(_) => {}
    }
}

pub async fn restore(app: &AppHandle) {
    let saved = token::read(app).await.zip(profile::read(app));
    let token = saved.as_ref().map(|(token, _)| token.clone());
    show(app, saved);
    if let Some(token) = token {
        tauri::async_runtime::spawn(refresh(app.clone(), token));
    }
}

#[tauri::command]
pub fn get_account_state(account: State<Account>) -> AccountState {
    account.state().clone()
}

#[tauri::command]
pub async fn sign_in(app: AppHandle, login: String, password: String) -> Result<(), ApiError> {
    let body = json!({ "login": login, "password": password, "device": device() });
    let SignedIn { token } = api::post("auth/sign-in", body).await?;
    let profile = match api::get::<Profile>("me", &token).await {
        Ok(profile) => profile,
        Err(error) => {
            let _ = api::notify("auth/sign-out", &token).await;
            return Err(error);
        }
    };
    token::save(&app, token.clone()).await;
    profile::save(&app, &profile);
    show(&app, Some((token, profile)));
    Ok(())
}

#[tauri::command]
pub async fn sign_out(app: AppHandle) {
    let token = app.state::<Account>().state().token.take();
    forget(&app).await;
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
    fn never_shows_the_token_to_the_page() {
        let profile = Profile { id: "1".into(), nickname: Some("Steve".into()), minecraft_name: None };
        let state = AccountState { is_known: true, profile: Some(profile), token: Some("secret".into()) };
        assert!(!serde_json::to_string(&state).unwrap().contains("secret"));
    }
}