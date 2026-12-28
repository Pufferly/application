use crate::application::storage::saved::Saved;
use crate::backend::account::Account;
use crate::backend::api::{self, ApiError};
use crate::backend::live::Live;
use crate::instances;
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use std::collections::HashMap;
use tauri::{AppHandle, Manager, async_runtime};
use tokio::sync::Mutex;
use uuid::Uuid;

const MOST_SENT: usize = 50;
const UNSENT: Saved<HashMap<String, Vec<GameSession>>> = Saved::file("game-sessions.json");

static SENDING: Mutex<()> = Mutex::const_new(());

#[derive(Clone, Debug, PartialEq, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct GameSession {
    id: Uuid,
    started_at: u64,
    pub seconds: u64
}

impl GameSession {
    pub fn start(now: u64) -> Self {
        Self { id: Uuid::new_v4(), started_at: now, seconds: 0 }
    }

    fn to_server(&self, now: u64) -> Value {
        let passed = now.saturating_sub(self.started_at) / 1000;
        json!({ "id": self.id, "startedAgo": passed.max(self.seconds), "seconds": self.seconds })
    }
}

fn put(unsent: &mut Vec<GameSession>, session: GameSession) {
    unsent.retain(|known| known.id != session.id);
    unsent.push(session);
}

fn accept(unsent: &mut Vec<GameSession>, sent: &[GameSession]) {
    unsent.retain(|session| !sent.contains(session));
}

pub fn keep(app: &AppHandle, player: &str, session: GameSession) {
    let _ = UNSENT.change(app, |players| put(players.entry(player.into()).or_default(), session));
}

fn unsent_of(app: &AppHandle, player: &str) -> Vec<GameSession> {
    let mut sessions = UNSENT.read(app).and_then(|mut players| players.remove(player)).unwrap_or_default();
    sessions.truncate(MOST_SENT);
    sessions
}

async fn send(app: &AppHandle) -> Result<(), ApiError> {
    let _turn = SENDING.lock().await;
    let account = app.state::<Account>();
    let Some(player) = account.profile_id() else { return Ok(()) };
    loop {
        let sessions = unsent_of(app, &player);
        if sessions.is_empty() || app.state::<Live>().state().status.is_offline() {
            return Ok(());
        }
        let api = api::player(app).await?;
        if account.profile_id().as_ref() != Some(&player) {
            return Ok(());
        }
        let now = instances::now();
        let body: Vec<Value> = sessions.iter().map(|session| session.to_server(now)).collect();
        api.tell("me/game-sessions", json!({ "sessions": body })).await?;
        let accepted = UNSENT.change(app, |players| {
            if let Some(unsent) = players.get_mut(&player) {
                accept(unsent, &sessions);
            }
            players.retain(|_, unsent| !unsent.is_empty());
        });
        accepted.map_err(|_| ApiError::local("not-saved"))?;
    }
}

pub fn send_soon(app: &AppHandle) {
    let app = app.clone();
    async_runtime::spawn(async move {
        let _ = send(&app).await;
    });
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn keeps_what_was_played_while_sending() {
        let first = GameSession { seconds: 60, ..GameSession::start(1) };
        let second = GameSession::start(2);
        let mut unsent = Vec::new();
        put(&mut unsent, first.clone());
        put(&mut unsent, second.clone());
        let sent = unsent.clone();
        let longer = GameSession { seconds: 120, ..first };
        put(&mut unsent, longer.clone());
        accept(&mut unsent, &sent);
        assert_eq!(unsent, [longer]);
    }

    #[test]
    fn tells_how_long_ago_the_game_started_even_if_the_clock_moved_back() {
        let session = GameSession { seconds: 60, ..GameSession::start(100_000) };
        assert_eq!(session.to_server(400_000)["startedAgo"], 300);
        assert_eq!(session.to_server(5)["startedAgo"], 60);
    }
}