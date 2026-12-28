use super::{address, default_skin, read, rejected, send};
use crate::backend::CLIENT;
use crate::backend::api::ApiError;
use base64::Engine;
use base64::prelude::BASE64_STANDARD;
use reqwest::StatusCode;
use serde::Deserialize;
use uuid::Uuid;

const PLAYER_URL: &str = "https://sessionserver.mojang.com/session/minecraft/profile";
const TEXTURES: &str = "textures.minecraft.net/texture/";
const PNG_START: &[u8] = b"\x89PNG\r\n\x1a\n";

#[derive(Deserialize)]
struct Player {
    properties: Vec<Property>
}

#[derive(Deserialize)]
struct Property {
    name: String,
    value: String
}

#[derive(Deserialize)]
struct Textures {
    textures: Worn
}

#[derive(Deserialize)]
#[serde(rename_all = "UPPERCASE")]
struct Worn {
    skin: Option<Texture>
}

#[derive(Deserialize)]
struct Texture {
    url: String
}

pub fn safe_url(url: &str) -> Option<String> {
    let (_, texture) = url.split_once(TEXTURES)?;
    let is_texture = texture.chars().all(|char| char.is_ascii_hexdigit());
    is_texture.then(|| format!("https://{TEXTURES}{texture}"))
}

fn url_of(player: &Player) -> Option<String> {
    let property = player.properties.iter().find(|property| property.name == "textures")?;
    let textures: Textures = serde_json::from_slice(&BASE64_STANDARD.decode(&property.value).ok()?).ok()?;
    safe_url(&textures.textures.skin?.url)
}

fn is_png(image: &[u8]) -> bool {
    image.starts_with(PNG_START)
}

pub fn to_page(image: &[u8]) -> Option<String> {
    is_png(image).then(|| format!("data:image/png;base64,{}", BASE64_STANDARD.encode(image)))
}

async fn find(uuid: &str) -> Result<Option<String>, ApiError> {
    let response = send(CLIENT.get(address(&format!("{PLAYER_URL}/{uuid}")))).await?;
    if response.status() == StatusCode::NO_CONTENT {
        return Ok(None);
    }
    Ok(url_of(&read(response).await?))
}

async fn download(url: &str) -> Result<Vec<u8>, ApiError> {
    let response = send(CLIENT.get(address(url))).await?;
    if !response.status().is_success() {
        return Err(rejected());
    }
    let image = response.bytes().await.map_err(|_| rejected())?.to_vec();
    if is_png(&image) { Ok(image) } else { Err(rejected()) }
}

pub async fn load(minecraft_uuid: Option<&str>, player: Uuid) -> Result<Vec<u8>, ApiError> {
    let worn = match minecraft_uuid {
        Some(uuid) => find(uuid).await?,
        None => None
    };
    let url = worn.unwrap_or_else(|| format!("https://{TEXTURES}{}", default_skin::texture_of(player)));
    download(&url).await
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    fn url_from(textures: &str) -> Option<String> {
        let value = BASE64_STANDARD.encode(textures);
        let player = json!({ "properties": [{ "name": "textures", "value": value }] });
        url_of(&serde_json::from_value(player).unwrap())
    }

    #[test]
    fn takes_only_skins_from_minecraft() {
        let safe = Some("https://textures.minecraft.net/texture/ab12".to_string());
        assert_eq!(safe_url("http://textures.minecraft.net/texture/ab12"), safe);
        assert_eq!(safe_url("https://example.com/ab12"), None);
        assert_eq!(safe_url("https://textures.minecraft.net/texture/ab)12"), None);
    }

    #[test]
    fn finds_the_skin_a_player_wears() {
        let worn = r#"{"textures":{"SKIN":{"url":"http://textures.minecraft.net/texture/ab12"},"CAPE":{"url":"x"}}}"#;
        assert_eq!(url_from(worn).as_deref(), Some("https://textures.minecraft.net/texture/ab12"));
        assert_eq!(url_from(r#"{"textures":{}}"#), None);
    }

    #[test]
    fn shows_the_page_only_pictures() {
        assert!(to_page(PNG_START).unwrap().starts_with("data:image/png;base64,iVBOR"));
        assert_eq!(to_page(b"<html>"), None);
    }
}