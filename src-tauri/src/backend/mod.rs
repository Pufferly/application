pub mod account;
pub mod api;
mod connection;
pub mod friends;
pub mod holidays;
mod images;
pub mod links;
pub mod live;
pub mod news;
pub mod news_reads;
pub mod password_reset;
pub mod role_icons;
pub mod sign_up;

pub use connection::{ConnectionError, check};

use reqwest::Client;
use std::sync::LazyLock;
use std::time::Duration;

const LOCAL_URL: &str = "http://localhost:3000";
const PUBLIC_URL: &str = "https://api.pufferly.net";
const REQUEST_TIMEOUT: Duration = Duration::from_secs(5);

pub static CLIENT: LazyLock<Client> = LazyLock::new(|| {
    Client::builder()
        .user_agent(concat!("Pufferly/", env!("CARGO_PKG_VERSION")))
        .timeout(REQUEST_TIMEOUT)
        .build()
        .expect("the network client could not start")
});

pub fn url() -> String {
    if cfg!(debug_assertions) {
        std::env::var("PUFFERLY_API_URL").unwrap_or_else(|_| LOCAL_URL.into())
    } else {
        PUBLIC_URL.into()
    }
}