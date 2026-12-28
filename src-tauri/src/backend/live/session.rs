use super::state::{Live, LiveStatus};
use crate::backend;
use crate::backend::account::{self, Account};
use crate::backend::api::ApiError;
use crate::backend::community::friends::{self, Presence};
use crate::backend::content::links;
use crate::backend::panel::{self, Question};
use crate::game::sessions;
use futures_util::{SinkExt, StreamExt};
use serde::Deserialize;
use serde_json::{Map, Value, json};
use std::time::Duration;
use tauri::{AppHandle, Manager};
use tokio::time::{Instant, sleep_until, timeout};
use tokio_tungstenite::connect_async;
use tokio_tungstenite::tungstenite::client::IntoClientRequest;
use tokio_tungstenite::tungstenite::handshake::client::Request;
use tokio_tungstenite::tungstenite::http::HeaderValue;
use tokio_tungstenite::tungstenite::http::header::USER_AGENT;
use tokio_tungstenite::tungstenite::{Bytes, Message};

const LIVE_PATH: &str = "/api/v1/live";
const CONNECT_LIMIT: Duration = Duration::from_secs(15);
const SILENCE_LIMIT: Duration = Duration::from_secs(75);
const PROBE_LIMIT: Duration = Duration::from_secs(5);
const LINKS_TOPIC: &str = "links";
const URGENT_TOPICS: [&str; 2] = ["maintenance", "switches"];

#[derive(Deserialize)]
#[serde(tag = "type", rename_all = "kebab-case")]
enum ServerMessage {
    Ready {
        state: Map<String, Value>,
        within: u64
    },
    Changed {
        topic: String,
        value: Value,
        within: u64
    },
    Account {
        #[serde(rename = "isSignedIn")]
        is_signed_in: bool,
        error: Option<ApiError>
    },
    Friends,
    Presence(Presence),
    PanelSignIn(Question),
    #[serde(other)]
    Other
}

#[derive(Default)]
struct Delayed {
    at: Option<Instant>,
    topics: Map<String, Value>
}

impl Delayed {
    fn add(&mut self, topics: Map<String, Value>, within: u64, random: f64) {
        if topics.is_empty() {
            return;
        }
        self.at.get_or_insert_with(|| Instant::now() + Duration::from_secs(within).mul_f64(random));
        self.topics.extend(topics);
    }

    fn take(&mut self) -> Map<String, Value> {
        self.at = None;
        std::mem::take(&mut self.topics)
    }
}

fn split(topics: Map<String, Value>, is_first: bool) -> (Map<String, Value>, Map<String, Value>) {
    topics.into_iter().partition(|(topic, _)| is_first || URGENT_TOPICS.contains(&topic.as_str()))
}

fn request(base: &str) -> Option<Request> {
    let mut request = format!("{}{LIVE_PATH}", base.replacen("http", "ws", 1)).into_client_request().ok()?;
    let agent = HeaderValue::from_static(concat!("Pufferly/", env!("CARGO_PKG_VERSION")));
    request.headers_mut().insert(USER_AGENT, agent);
    Some(request)
}

fn hello(token: Option<&str>) -> Message {
    Message::text(json!({ "token": token }).to_string())
}

fn answer(app: &AppHandle, token: Option<&str>, is_signed_in: bool, error: Option<ApiError>) {
    let Some(token) = token.map(String::from) else { return };
    if is_signed_in {
        tauri::async_runtime::spawn(account::confirm(app.clone(), token));
    } else if let Some(error) = error {
        tauri::async_runtime::spawn(account::end(app.clone(), token, error));
    }
}

fn receive(app: &AppHandle, text: &str, token: Option<&str>, delayed: &mut Delayed) -> bool {
    let (topics, within, is_ready) = match serde_json::from_str(text) {
        Ok(ServerMessage::Ready { state, within }) => (state, within, true),
        Ok(ServerMessage::Changed { topic, value, within }) => (Map::from_iter([(topic, value)]), within, false),
        Ok(ServerMessage::Account { is_signed_in, error }) => {
            if is_signed_in {
                friends::announce(app);
                sessions::send_soon(app);
            }
            answer(app, token, is_signed_in, error);
            return false;
        }
        Ok(ServerMessage::Friends) => {
            friends::announce(app);
            return false;
        }
        Ok(ServerMessage::Presence(presence)) => {
            friends::announce_presence(app, presence);
            return false;
        }
        Ok(ServerMessage::PanelSignIn(question)) => {
            panel::ask(app, question);
            return false;
        }
        Ok(ServerMessage::Other) | Err(_) => return false
    };
    if let Some(value) = topics.get(LINKS_TOPIC) {
        links::keep(app, value);
    }
    let live = app.state::<Live>();
    if is_ready {
        live.set_spread(within);
    }
    let (urgent, later) = split(topics, live.state().topics.is_empty());
    super::change(app, |state| {
        state.status = LiveStatus::Online;
        state.topics.extend(urgent);
    });
    delayed.add(later, within, fastrand::f64());
    is_ready
}

pub async fn run(app: &AppHandle) -> bool {
    let Some(request) = request(&backend::url()) else { return false };
    let Ok(Ok((mut stream, _))) = timeout(CONNECT_LIMIT, connect_async(request)).await else { return false };
    let mut tokens = app.state::<Account>().watch_token();
    let mut token = tokens.borrow_and_update().clone();
    if stream.send(hello(token.as_deref())).await.is_err() {
        return false;
    }
    let live = app.state::<Live>();
    let mut is_ready = false;
    let mut delayed = Delayed::default();
    let mut deadline = Instant::now() + CONNECT_LIMIT;
    loop {
        tokio::select! {
            frame = stream.next() => {
                match frame {
                    Some(Ok(Message::Text(text))) => is_ready |= receive(app, &text, token.as_deref(), &mut delayed),
                    Some(Ok(Message::Close(_)) | Err(_)) | None => return is_ready,
                    Some(Ok(_)) => {}
                }
                if is_ready {
                    deadline = Instant::now() + SILENCE_LIMIT;
                }
            }
            Ok(()) = tokens.changed() => {
                token = tokens.borrow_and_update().clone();
                if stream.send(hello(token.as_deref())).await.is_err() {
                    return is_ready;
                }
            }
            () = live.woken() => {
                if stream.send(Message::Ping(Bytes::new())).await.is_err() {
                    return is_ready;
                }
                deadline = deadline.min(Instant::now() + PROBE_LIMIT);
            }
            () = sleep_until(delayed.at.unwrap_or(deadline)), if delayed.at.is_some() => {
                let topics = delayed.take();
                super::change(app, |state| state.topics.extend(topics));
            }
            () = sleep_until(deadline) => return is_ready
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn topics(names: &[&str]) -> Map<String, Value> {
        names.iter().map(|name| (name.to_string(), json!(1))).collect()
    }

    #[test]
    fn hurries_only_with_what_matters_now() {
        let (urgent, later) = split(topics(&["maintenance", "switches", "news"]), false);
        assert_eq!((urgent, later), (topics(&["maintenance", "switches"]), topics(&["news"])));
        assert!(split(topics(&["maintenance", "news"]), true).1.is_empty());
    }

    #[test]
    fn collects_later_topics_into_one_moment() {
        let mut delayed = Delayed::default();
        delayed.add(topics(&["news"]), 10, 0.5);
        let at = delayed.at;
        delayed.add(topics(&["holidays"]), 60, 1.0);
        assert_eq!(delayed.at, at);
        assert_eq!(delayed.take(), topics(&["news", "holidays"]));
        assert!(delayed.at.is_none());
    }

    #[test]
    fn understands_the_server() {
        let read = |text| serde_json::from_str::<ServerMessage>(text);
        assert!(matches!(read(r#"{"type":"ready","state":{"news":"a"},"within":0}"#), Ok(ServerMessage::Ready { .. })));
        assert!(matches!(
            read(r#"{"type":"account","isSignedIn":true}"#),
            Ok(ServerMessage::Account { is_signed_in: true, error: None })
        ));
        let blocked = read(r#"{"type":"account","isSignedIn":false,"error":{"code":"account-blocked","reason":"x"}}"#);
        assert!(matches!(blocked, Ok(ServerMessage::Account { error: Some(error), .. }) if error.details["reason"] == "x"));
        assert!(matches!(read(r#"{"type":"friends"}"#), Ok(ServerMessage::Friends)));
        assert!(matches!(read(r#"{"type":"presence","id":"a1","isOnline":true}"#), Ok(ServerMessage::Presence(_))));
        assert!(matches!(
            read(r#"{"type":"panel-sign-in","id":"a1","code":"3K7QAB","browser":"Edge, Windows"}"#),
            Ok(ServerMessage::PanelSignIn(_))
        ));
        assert!(matches!(read(r#"{"type":"something-new"}"#), Ok(ServerMessage::Other)));
    }

    #[test]
    fn asks_the_safe_address_and_survives_a_broken_answer() {
        assert_eq!(request("https://api.pufferly.net").unwrap().uri(), "wss://api.pufferly.net/api/v1/live");
        let listener = std::net::TcpListener::bind("127.0.0.1:0").unwrap();
        let address = listener.local_addr().unwrap();
        std::thread::spawn(move || drop(listener.accept()));
        let request = request(&format!("https://{address}")).unwrap();
        assert!(tauri::async_runtime::block_on(connect_async(request)).is_err());
    }
}