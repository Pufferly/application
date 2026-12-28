use super::{address, default_skin, read, rejected, send};
use crate::backend::CLIENT;
use crate::backend::api::ApiError;
use base64::Engine;
use base64::prelude::BASE64_STANDARD;
use reqwest::StatusCode;
use serde::{Deserialize, Serialize};
use uuid::Uuid;

const PLAYER_URL: &str = "https://sessionserver.mojang.com/session/minecraft/profile";
const TEXTURES: &str = "textures.minecraft.net/texture/";
const PAGE_START: &str = "data:image/png;base64,";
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
    url: String,
    metadata: Option<Metadata>
}

#[derive(Deserialize)]
struct Metadata {
    model: Option<Model>
}

#[derive(Clone, Copy, Debug, PartialEq, Deserialize, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum Model {
    Classic,
    Slim
}

impl Model {
    pub fn name(self) -> &'static str {
        match self {
            Self::Classic => "classic",
            Self::Slim => "slim"
        }
    }
}

#[derive(Debug, PartialEq)]
pub struct Skin {
    pub id: String,
    pub model: Option<Model>
}

fn is_texture(id: &str) -> bool {
    !id.is_empty() && id.bytes().all(|char| char.is_ascii_hexdigit())
}

pub fn id_of(url: &str) -> Option<&str> {
    url.split_once(TEXTURES).map(|(_, id)| id).filter(|id| is_texture(id))
}

pub fn safe_url(url: &str) -> Option<String> {
    id_of(url).map(|id| format!("https://{TEXTURES}{id}"))
}

fn worn_by(player: &Player) -> Option<Skin> {
    let property = player.properties.iter().find(|property| property.name == "textures")?;
    let textures: Textures = serde_json::from_slice(&BASE64_STANDARD.decode(&property.value).ok()?).ok()?;
    let texture = textures.textures.skin?;
    let model = texture.metadata.and_then(|metadata| metadata.model).unwrap_or(Model::Classic);
    Some(Skin { id: id_of(&texture.url)?.into(), model: Some(model) })
}

fn is_png(image: &[u8]) -> bool {
    image.starts_with(PNG_START)
}

pub fn to_page(image: &[u8]) -> Option<String> {
    is_png(image).then(|| format!("{PAGE_START}{}", BASE64_STANDARD.encode(image)))
}

pub fn from_page(image: &str) -> Option<Vec<u8>> {
    BASE64_STANDARD.decode(image.strip_prefix(PAGE_START)?).ok().filter(|image| is_png(image))
}

async fn find(uuid: &str) -> Result<Option<Skin>, ApiError> {
    let response = send(CLIENT.get(address(&format!("{PLAYER_URL}/{uuid}")))).await?;
    if response.status() == StatusCode::NO_CONTENT {
        return Ok(None);
    }
    Ok(worn_by(&read(response).await?))
}

pub async fn download(id: &str) -> Result<Vec<u8>, ApiError> {
    if !is_texture(id) {
        return Err(rejected());
    }
    let response = send(CLIENT.get(address(&format!("https://{TEXTURES}{id}")))).await?;
    if !response.status().is_success() {
        return Err(rejected());
    }
    let image = response.bytes().await.map_err(|_| rejected())?.to_vec();
    if is_png(&image) { Ok(image) } else { Err(rejected()) }
}

pub async fn worn(minecraft_uuid: Option<&str>, chosen: Option<&str>, player: Uuid) -> Result<Skin, ApiError> {
    let worn = match minecraft_uuid {
        Some(uuid) => find(uuid).await?,
        None => chosen.map(|id| Skin { id: id.into(), model: None })
    };
    Ok(worn.unwrap_or_else(|| Skin { id: default_skin::texture_of(player).into(), model: None }))
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    fn skin_from(textures: &str) -> Option<Skin> {
        let value = BASE64_STANDARD.encode(textures);
        let player = json!({ "properties": [{ "name": "textures", "value": value }] });
        worn_by(&serde_json::from_value(player).unwrap())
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
        assert_eq!(skin_from(worn), Some(Skin { id: "ab12".into(), model: Some(Model::Classic) }));
        let slim = r#"{"textures":{"SKIN":{"url":"http://textures.minecraft.net/texture/c3","metadata":{"model":"slim"}}}}"#;
        assert_eq!(skin_from(slim), Some(Skin { id: "c3".into(), model: Some(Model::Slim) }));
        assert_eq!(skin_from(r#"{"textures":{}}"#), None);
    }

    #[test]
    fn shows_the_page_only_pictures() {
        assert!(to_page(PNG_START).unwrap().starts_with("data:image/png;base64,iVBOR"));
        assert_eq!(to_page(b"<html>"), None);
        assert_eq!(from_page(&to_page(PNG_START).unwrap()).as_deref(), Some(PNG_START));
        assert_eq!(from_page(&format!("{PAGE_START}{}", BASE64_STANDARD.encode("<html>"))), None);
    }
}