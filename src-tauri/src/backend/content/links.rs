use crate::application::storage::saved::Saved;
use reqwest::Url;
use serde::{Deserialize, Serialize};
use serde_json::Value;
use tauri::AppHandle;

const LINKS: Saved<Links> = Saved::file("links.json");

#[derive(Debug, Default, PartialEq, Deserialize, Serialize)]
#[serde(default)]
pub struct Links {
    discord: Option<String>,
    telegram: Option<String>,
    youtube: Option<String>
}

fn is_link_of(hosts: &[&str], text: &str) -> bool {
    Url::parse(text).is_ok_and(|url| url.scheme() == "https" && url.host_str().is_some_and(|host| hosts.contains(&host)))
}

impl Links {
    fn checked(self) -> Self {
        Self {
            discord: self.discord.filter(|link| is_link_of(&["discord.gg", "discord.com"], link)),
            telegram: self.telegram.filter(|link| is_link_of(&["t.me"], link)),
            youtube: self.youtube.filter(|link| is_link_of(&["youtube.com", "www.youtube.com"], link))
        }
    }
}

pub fn keep(app: &AppHandle, value: &Value) {
    if let Ok(links) = Links::deserialize(value) {
        LINKS.save(app, &links.checked());
    }
}

#[tauri::command]
pub fn get_links(app: AppHandle) -> Links {
    LINKS.read(&app).unwrap_or_default().checked()
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn opens_only_known_places() {
        let links = Links::deserialize(json!({
            "discord": "https://discord.gg/pufferly", "telegram": "https://evil.example/t.me", "youtube": "http://youtube.com/@pufferly", "new": 1
        }));
        let discord = Some("https://discord.gg/pufferly".into());
        assert_eq!(links.unwrap().checked(), Links { discord, ..Default::default() });
        assert_eq!(Links::deserialize(json!({ "telegram": null })).unwrap(), Links::default());
    }
}