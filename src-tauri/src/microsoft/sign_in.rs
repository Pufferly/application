use super::device::{self, DeviceCode, Tokens};
use super::minecraft;
use crate::application::storage::player::token::{self, Secret};
use crate::backend::account::{self, SignedIn};
use crate::backend::api::{Api, ApiError, GUEST};
use reqwest::Method;
use serde::{Deserialize, Serialize};
use serde_json::json;
use std::sync::{Mutex, MutexGuard, PoisonError};
use tauri::{AppHandle, Manager, State};
use tauri_plugin_opener::OpenerExt;
use tokio::select;
use tokio::sync::watch;

const PAGE_URL: &str = "https://www.microsoft.com/link";

#[derive(Default)]
struct Progress {
    device: Option<DeviceCode>,
    tokens: Option<Tokens>,
    pending_token: Option<String>
}

#[derive(Default)]
pub struct Microsoft {
    attempt: watch::Sender<u64>,
    progress: Mutex<Progress>
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct UserCode {
    user_code: String
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct NewPlayer {
    name: String,
    email: Option<String>,
    skin_url: Option<String>
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Check {
    server_id: String
}

#[derive(Deserialize)]
#[serde(untagged)]
enum Answer {
    SignedIn(SignedIn),
    #[serde(rename_all = "camelCase")]
    SignUp {
        pending_token: String
    }
}

fn cancelled() -> ApiError {
    ApiError::local("cancelled")
}

impl Microsoft {
    fn progress(&self) -> MutexGuard<'_, Progress> {
        self.progress.lock().unwrap_or_else(PoisonError::into_inner)
    }

    fn attempt(&self) -> u64 {
        *self.attempt.borrow()
    }

    fn restart(&self) -> u64 {
        let mut progress = self.progress();
        *progress = Progress::default();
        self.attempt.send_modify(|attempt| *attempt += 1);
        self.attempt()
    }

    fn keep(&self, attempt: u64, change: impl FnOnce(&mut Progress)) -> Result<(), ApiError> {
        let mut progress = self.progress();
        if self.attempt() != attempt {
            return Err(cancelled());
        }
        change(&mut progress);
        Ok(())
    }

    async fn unless_cancelled<T>(
        &self,
        attempt: u64,
        work: impl Future<Output = Result<T, ApiError>>
    ) -> Result<T, ApiError> {
        let mut attempts = self.attempt.subscribe();
        select! {
            result = work => result,
            _ = attempts.wait_for(|current| *current != attempt) => Err(cancelled())
        }
    }
}

async fn enter(app: &AppHandle, token: String, tokens: Tokens) -> Result<(), ApiError> {
    account::open(app, token).await?;
    if let Some(refresh_token) = tokens.refresh_token {
        token::save(app, Secret::Microsoft, refresh_token).await;
    }
    Ok(())
}

pub async fn open_restored(app: &AppHandle, token: String) -> Result<(), ApiError> {
    let microsoft = app.state::<Microsoft>();
    let tokens = microsoft.progress().tokens.clone();
    match tokens {
        Some(tokens) => enter(app, token, tokens).await?,
        None => account::open(app, token).await?
    }
    microsoft.restart();
    Ok(())
}

async fn prove(tokens: &Tokens) -> Result<(minecraft::Player, Check), ApiError> {
    let token = minecraft::sign_in(&tokens.access_token).await?.access_token;
    let player = minecraft::player(&token).await.map_err(|mut error| {
        error.details.extend(tokens.email().map(|email| ("email".into(), email.into())));
        error
    })?;
    let check: Check = GUEST.post("auth/microsoft/start", json!({})).await?;
    minecraft::join(&token, &player, &check.server_id).await?;
    Ok((player, check))
}

#[tauri::command]
pub async fn start_microsoft_sign_in(microsoft: State<'_, Microsoft>) -> Result<UserCode, ApiError> {
    let attempt = microsoft.restart();
    let device = microsoft.unless_cancelled(attempt, device::request()).await?;
    let user_code = device.user_code.clone();
    microsoft.keep(attempt, |progress| progress.device = Some(device))?;
    Ok(UserCode { user_code })
}

#[tauri::command]
pub fn open_microsoft_page(app: AppHandle) {
    let _ = app.opener().open_url(PAGE_URL, None::<&str>);
}

#[tauri::command]
pub async fn wait_microsoft_sign_in(microsoft: State<'_, Microsoft>) -> Result<(), ApiError> {
    let attempt = microsoft.attempt();
    let device = microsoft.progress().device.clone().ok_or_else(cancelled)?;
    let tokens = microsoft.unless_cancelled(attempt, device::wait(&device)).await?;
    microsoft.keep(attempt, |progress| progress.tokens = Some(tokens))
}

#[tauri::command]
pub async fn finish_microsoft_sign_in(
    app: AppHandle,
    microsoft: State<'_, Microsoft>
) -> Result<Option<NewPlayer>, ApiError> {
    let attempt = microsoft.attempt();
    let tokens = microsoft.progress().tokens.clone().ok_or_else(cancelled)?;
    let (player, check) = microsoft.unless_cancelled(attempt, prove(&tokens)).await?;
    let body = json!({ "serverId": check.server_id, "name": player.name, "device": account::device() });
    match GUEST.post("auth/microsoft", body).await? {
        Answer::SignUp { pending_token } => {
            microsoft.keep(attempt, |progress| progress.pending_token = Some(pending_token))?;
            Ok(Some(NewPlayer { email: tokens.email(), skin_url: player.skin_url(), name: player.name }))
        }
        Answer::SignedIn(SignedIn { token }) => {
            if microsoft.attempt() != attempt {
                let _ = Api::signed(token).change(Method::POST, "auth/sign-out").await;
                return Err(cancelled());
            }
            enter(&app, token, tokens).await?;
            microsoft.restart();
            Ok(None)
        }
    }
}

#[tauri::command]
pub async fn sign_up_with_microsoft(
    app: AppHandle,
    microsoft: State<'_, Microsoft>,
    locale: String,
    terms_version: String
) -> Result<(), ApiError> {
    let (tokens, pending_token) = {
        let progress = microsoft.progress();
        progress.tokens.clone().zip(progress.pending_token.clone())
    }
    .ok_or_else(|| ApiError::local("sign-up-expired"))?;
    let body = json!({
        "pendingToken": pending_token,
        "isAgeConfirmed": true,
        "locale": locale,
        "termsVersion": terms_version,
        "device": account::device()
    });
    let SignedIn { token } = GUEST.post("auth/microsoft/sign-up", body).await?;
    enter(&app, token, tokens).await.map_err(|_| ApiError::local("account-created"))?;
    microsoft.restart();
    Ok(())
}

#[tauri::command]
pub fn cancel_microsoft_sign_in(microsoft: State<Microsoft>) {
    microsoft.restart();
}

#[cfg(test)]
mod tests {
    use super::*;
    use tauri::async_runtime::block_on;

    #[test]
    fn a_cancelled_attempt_leaves_nothing_behind() {
        let microsoft = Microsoft::default();
        let old = microsoft.restart();
        let current = microsoft.restart();
        let write = |progress: &mut Progress| progress.pending_token = Some("x".into());
        assert_eq!(microsoft.keep(old, write), Err(cancelled()));
        assert!(microsoft.progress().pending_token.is_none());
        assert_eq!(microsoft.keep(current, write), Ok(()));
        microsoft.restart();
        assert!(microsoft.progress().pending_token.is_none());
    }

    #[test]
    fn cancelling_stops_the_waiting() {
        let microsoft = Microsoft::default();
        let old = microsoft.restart();
        microsoft.restart();
        let result = block_on(microsoft.unless_cancelled(old, std::future::pending::<Result<(), ApiError>>()));
        assert_eq!(result, Err(cancelled()));
    }

    #[test]
    fn tells_a_new_player_from_a_known_one() {
        assert!(matches!(serde_json::from_str(r#"{"token":"a"}"#), Ok(Answer::SignedIn(_))));
        assert!(matches!(serde_json::from_str(r#"{"pendingToken":"a","name":"b"}"#), Ok(Answer::SignUp { .. })));
    }
}