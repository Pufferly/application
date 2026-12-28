pub mod presence;

use super::storage::launcher::language;
use super::storage::launcher::settings::SETTINGS;
use super::ui::windows;
use crate::backend::account::Account;
use crate::game::activities::Activities;
use discord_rich_presence::activity::{Activity, Assets, Button, Timestamps};
use discord_rich_presence::{DiscordIpc, DiscordIpcClient};
use presence::{Head, Presence, Situation};
use std::sync::mpsc::{Receiver, RecvTimeoutError, Sender, channel};
use std::thread;
use std::time::Duration;
use tauri::{AppHandle, Manager};

const CLIENT_ID: &str = "1447353561490133094";
const CHECK_STEP: Duration = Duration::from_secs(15);
const ANSWER: u32 = 1;

struct DiscordStatus {
    changes: Sender<()>
}

fn situation(app: &AppHandle) -> Option<Situation> {
    let activities = app.state::<Activities>();
    let playing = activities.playing().map(|(game, since)| Situation::Playing { game, since });
    let busy = playing.or_else(|| activities.downloading().map(|game| Situation::Downloading { name: game.name }));
    busy.or_else(|| windows::is_any_open(app).then_some(Situation::Choosing))
}

fn current(app: &AppHandle) -> Option<Presence> {
    let is_enabled = SETTINGS.read(app).unwrap_or_default().is_discord_status_enabled;
    let situation = is_enabled.then(|| situation(app)).flatten()?;
    let account = app.state::<Account>();
    let head = account.profile().and_then(|profile| Head::of(&profile, account.skin_id().as_deref()));
    Some(Presence::of(situation, head, language::current(app)))
}

fn activity_of(presence: &Presence) -> Activity<'_> {
    let mut assets = Assets::new().large_image("pufferly").large_text("Pufferly");
    if let Some(Head { image, nickname }) = &presence.head {
        assets = assets.small_image(image).small_text(nickname);
    }
    let (label, url) = presence.button;
    let activity = Activity::new()
        .details(&presence.details)
        .state(&presence.state)
        .assets(assets)
        .buttons(vec![Button::new(label, url)]);
    match presence.since {
        Some(since) => activity.timestamps(Timestamps::new().start(since)),
        None => activity
    }
}

fn is_answered(client: &mut DiscordIpcClient) -> bool {
    client.recv().is_ok_and(|(kind, _)| kind == ANSWER)
}

fn connect() -> Option<DiscordIpcClient> {
    let mut client = DiscordIpcClient::new(CLIENT_ID);
    client.connect().ok()?;
    Some(client)
}

fn show(client: Option<DiscordIpcClient>, presence: &Presence) -> Option<DiscordIpcClient> {
    let mut client = client.or_else(connect)?;
    let is_shown = client.set_activity(activity_of(presence)).is_ok() && is_answered(&mut client);
    is_shown.then_some(client)
}

fn clear(mut client: DiscordIpcClient) {
    if client.clear_activity().is_ok() {
        is_answered(&mut client);
    }
    let _ = client.close();
}

fn keep(app: &AppHandle, changes: &Receiver<()>) {
    let mut client = None;
    loop {
        match current(app) {
            Some(presence) => client = show(client, &presence),
            None => {
                if let Some(client) = client.take() {
                    clear(client);
                }
            }
        }
        if changes.recv_timeout(CHECK_STEP) == Err(RecvTimeoutError::Disconnected) {
            return;
        }
        while changes.try_recv().is_ok() {}
    }
}

pub fn start(app: &AppHandle) {
    let (sender, changes) = channel();
    app.manage(DiscordStatus { changes: sender });
    let app = app.clone();
    thread::spawn(move || keep(&app, &changes));
}

pub fn refresh(app: &AppHandle) {
    if let Some(status) = app.try_state::<DiscordStatus>() {
        let _ = status.changes.send(());
    }
}