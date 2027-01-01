pub mod capes;
pub mod deletion;
pub mod password_reset;
pub mod sign_up;
pub mod terms;
pub mod wardrobe;

use super::api::{Api, ApiError, GUEST};
use crate::application::discord;
use crate::application::storage::player::profile::{PROFILE, Profile};
use crate::application::storage::player::skin as saved_skin;
use crate::application::storage::player::token::{self, Secret};
use crate::application::ui::windows;
use crate::microsoft::skin::{self, Model};
use reqwest::Method;
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use std::sync::{Mutex, MutexGuard, PoisonError};
use std::time::Duration;
use terms::Terms;
use tauri::{AppHandle, Emitter, Manager, State, async_runtime};
use tokio::sync::watch;
use tokio::time::{Instant, timeout};

const STATE_EVENT: &str = "account:state";
const LONGEST_NAME: usize = 64;
const TOKEN_LIMIT: Duration = Duration::from_secs(3);
const MOJANG_DELAY: Duration = Duration::from_secs(2 * 60);

#[derive(Clone, Default, Serialize)]
#[serde(rename_all = "camelCase")]
struct Worn {
    skin: Option<String>,
    skin_id: Option<String>,
    skin_model: Option<Model>,
    #[serde(skip)]
    changed_at: Option<Instant>,
    #[serde(skip)]
    is_kept: bool
}

#[derive(Clone, Default, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AccountState {
    is_known: bool,
    profile: Option<Profile>,
    #[serde(flatten)]
    worn: Worn,
    ended: Option<ApiError>,
    terms: Option<Terms>,
    #[serde(skip)]
    is_fresh: bool
}

impl AccountState {
    fn wears(&self, profile: &Profile) -> bool {
        self.profile.as_ref().is_some_and(|current| {
            current.id == profile.id
                && current.game_id() == profile.game_id()
                && current.default_skin == profile.default_skin
                && current.skin_hash == profile.skin_hash
                && current.skin_model == profile.skin_model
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

    pub fn skin_id(&self) -> Option<String> {
        self.state().worn.skin_id.clone()
    }

    pub async fn token(&self) -> Result<String, ApiError> {
        let mut token = self.watch_token();
        let known = timeout(TOKEN_LIMIT, token.wait_for(Option::is_some)).await;
        known.ok().and_then(Result::ok).and_then(|token| token.clone()).ok_or_else(|| ApiError::local("unauthorized"))
    }
}

#[derive(Deserialize)]
struct Me {
    #[serde(flatten)]
    profile: Profile,
    terms: Option<Terms>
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

fn show_terms(app: &AppHandle, token: &str, terms: Option<Terms>) {
    let account = app.state::<Account>();
    if account.has(token) {
        let mut state = account.state();
        state.terms = terms;
        let _ = app.emit_to(windows::MAIN, STATE_EVENT, state.clone());
    }
}

fn show_signed_in(app: &AppHandle, Me { profile, terms }: Me, is_fresh: bool) {
    PROFILE.save(app, &profile);
    let worn = {
        let account = app.state::<Account>();
        let state = account.state();
        if state.wears(&profile) { state.worn.clone() } else { Worn::default() }
    };
    let is_settled = worn.changed_at.is_none_or(|changed_at| changed_at.elapsed() > MOJANG_DELAY);
    show(app, AccountState { profile: Some(profile.clone()), worn, terms, is_fresh, ..Default::default() });
    if is_settled {
        async_runtime::spawn(refresh_skin(app.clone(), profile));
    }
}

async fn refresh_skin(app: AppHandle, profile: Profile) {
    let started_at = Instant::now();
    let Ok((skin, image)) = wardrobe::worn_by(&profile).await else { return };
    let account = app.state::<Account>();
    let mut state = account.state();
    if !state.wears(&profile) || state.worn.changed_at.is_some_and(|changed_at| changed_at > started_at) {
        return;
    }
    saved_skin::save(&app, Some(&image));
    let is_kept = state.worn.is_kept && state.worn.skin_id.as_ref() == Some(&skin.id);
    let page = skin::to_page(&image);
    state.worn = Worn { skin: page, skin_id: Some(skin.id), skin_model: skin.model, changed_at: None, is_kept };
    let _ = app.emit_to(windows::MAIN, STATE_EVENT, state.clone());
    discord::refresh(&app);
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
    let answer = Api::signed(token.clone()).get::<Me>("me").await;
    if !app.state::<Account>().has(&token) {
        return;
    }
    match answer {
        Ok(me) => show_signed_in(&app, me, false),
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
    let skin_id = profile.as_ref().and_then(|profile| profile.skin_hash.clone().or_else(|| profile.default_skin.clone()));
    let skin_model = profile.as_ref().and_then(|profile| profile.skin_model);
    show(app, AccountState { profile, worn: Worn { skin, skin_id, skin_model, ..Default::default() }, ..Default::default() });
    app.state::<Account>().token.send_replace(token);
}

#[tauri::command]
pub fn get_account_state(account: State<Account>) -> AccountState {
    account.state().clone()
}

pub async fn open(app: &AppHandle, token: String) -> Result<(), ApiError> {
    let api = Api::signed(token.clone());
    let me = match api.get::<Me>("me").await {
        Ok(me) => me,
        Err(error) => {
            let _ = api.change(Method::POST, "auth/sign-out").await;
            return Err(error);
        }
    };
    token::save(app, Secret::Account, token.clone()).await;
    show_signed_in(app, me, true);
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
    fn reads_the_player_with_and_without_new_terms() {
        let me = |terms: Value| {
            let mut answer = json!({ "id": "1", "nickname": "Notch", "email": null });
            answer["terms"] = terms;
            serde_json::from_value::<Me>(answer).unwrap()
        };
        let change = json!({ "title": { "ru": "a" }, "text": { "ru": "b" } });
        let terms = json!({ "version": "2027-01-15", "isInForce": true, "changes": [change] });
        assert_eq!(serde_json::to_value(me(terms.clone()).terms).unwrap(), terms);
        assert!(me(Value::Null).terms.is_none() && me(Value::Null).profile.nickname.is_some());
        assert!(serde_json::from_value::<Me>(json!({ "id": "1" })).unwrap().terms.is_none());
    }

    #[test]
    fn tells_the_page_why_the_sign_in_ended() {
        let error = serde_json::from_value(json!({ "code": "account-blocked", "until": null, "reason": "x" })).unwrap();
        let state = AccountState { ended: Some(error), ..Default::default() };
        assert_eq!(serde_json::to_value(state).unwrap()["ended"]["reason"], "x");
    }
}