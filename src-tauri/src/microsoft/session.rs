use super::device::{self, Tokens};
use super::minecraft;
use super::rejected;
use crate::application::storage::player::token::{self, Secret};
use crate::backend::account::Account;
use crate::backend::api::ApiError;
use std::time::Duration;
use tauri::{AppHandle, Manager};
use tokio::sync::Mutex;
use tokio::time::Instant;

const LONGEST_GAME: Duration = Duration::from_secs(12 * 60 * 60);

#[derive(Clone)]
pub struct Session {
    pub name: String,
    pub id: String,
    pub token: String,
    ends_at: Instant
}

#[derive(Default)]
pub struct Sessions {
    last: Mutex<Option<Session>>
}

impl Session {
    fn fits(&self, id: &str) -> bool {
        self.id == id && self.ends_at > Instant::now() + LONGEST_GAME
    }
}

async fn renew(refresh_token: &str, id: &str) -> Result<(Tokens, Session), ApiError> {
    let tokens = device::refresh(refresh_token).await?;
    let token = minecraft::sign_in(&tokens.access_token).await?;
    let player = minecraft::player(&token.access_token).await?;
    if player.id != id {
        return Err(rejected());
    }
    let ends_at = Instant::now() + Duration::from_secs(token.expires_in);
    Ok((tokens, Session { name: player.name, id: player.id, token: token.access_token, ends_at }))
}

pub async fn open(app: &AppHandle, uuid: &str) -> Result<Option<Session>, ApiError> {
    let id = uuid.replace("-", "");
    let sessions = app.state::<Sessions>();
    let mut last = sessions.last.lock().await;
    let Some(refresh_token) = token::read(app, Secret::Microsoft).await else { return Ok(None) };
    if let Some(session) = last.as_ref().filter(|session| session.fits(&id)) {
        return Ok(Some(session.clone()));
    }
    let (tokens, session) = renew(&refresh_token, &id).await?;
    let current = app.state::<Account>().profile().and_then(|profile| profile.minecraft_uuid);
    if current.as_deref() != Some(uuid) {
        return Err(rejected());
    }
    if let Some(refresh_token) = tokens.refresh_token {
        token::save(app, Secret::Microsoft, refresh_token).await;
    }
    *last = Some(session.clone());
    Ok(Some(session))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_session_is_used_again_only_by_its_player_and_while_it_lasts() {
        let session = |hours: u64| Session {
            name: "Notch".into(),
            id: "1".into(),
            token: "x".into(),
            ends_at: Instant::now() + Duration::from_secs(hours * 60 * 60)
        };
        assert!(session(24).fits("1"));
        assert!(!session(24).fits("2"));
        assert!(!session(6).fits("1"));
    }
}