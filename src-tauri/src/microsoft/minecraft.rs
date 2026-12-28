use super::skin::{self, Model, Skin};
use super::{address, read, rejected, send};
use crate::backend::CLIENT;
use crate::backend::api::ApiError;
use reqwest::multipart::{Form, Part};
use reqwest::{RequestBuilder, StatusCode};
use serde::Deserialize;
use serde_json::{Value, json};

const XBOX_URL: &str = "https://user.auth.xboxlive.com/user/authenticate";
const XSTS_URL: &str = "https://xsts.auth.xboxlive.com/xsts/authorize";
const SIGN_IN_URL: &str = "https://api.minecraftservices.com/authentication/login_with_xbox";
const PROFILE_URL: &str = "https://api.minecraftservices.com/minecraft/profile";
const SKINS_URL: &str = "https://api.minecraftservices.com/minecraft/profile/skins";
const CAPE_URL: &str = "https://api.minecraftservices.com/minecraft/profile/capes/active";
const JOIN_URL: &str = "https://sessionserver.mojang.com/session/minecraft/join";

#[derive(Deserialize)]
#[serde(rename_all = "PascalCase")]
struct Xbox {
    token: String,
    display_claims: XboxClaims
}

#[derive(Deserialize)]
struct XboxClaims {
    xui: Vec<XboxUser>
}

#[derive(Deserialize)]
struct XboxUser {
    uhs: String
}

#[derive(Deserialize)]
struct XboxRefusal {
    #[serde(rename = "XErr")]
    reason: u64
}

#[derive(Deserialize)]
pub struct MinecraftToken {
    pub access_token: String,
    pub expires_in: u64
}

#[derive(Deserialize)]
struct PlayerSkin {
    state: String,
    url: String,
    #[serde(default)]
    variant: String
}

#[derive(Deserialize)]
pub struct Player {
    pub id: String,
    pub name: String,
    #[serde(default)]
    skins: Vec<PlayerSkin>,
    #[serde(default)]
    capes: Vec<PlayerCape>
}

#[derive(Deserialize)]
struct PlayerCape {
    id: String,
    state: String,
    url: String,
    alias: Option<String>
}

#[derive(Debug, PartialEq)]
pub struct Cape {
    pub id: String,
    pub name: Option<String>,
    pub url: String,
    pub is_worn: bool
}

impl Player {
    pub fn skin_url(&self) -> Option<String> {
        skin::safe_url(&self.active_skin()?.url)
    }

    pub fn worn(&self) -> Option<Skin> {
        let PlayerSkin { url, variant, .. } = self.active_skin()?;
        let model = if variant.eq_ignore_ascii_case(Model::Slim.name()) { Model::Slim } else { Model::Classic };
        Some(Skin { id: skin::id_of(url)?.into(), model: Some(model) })
    }

    pub fn capes(self) -> Vec<Cape> {
        let shown = |cape: PlayerCape| {
            Some(Cape { url: skin::safe_url(&cape.url)?, is_worn: cape.state == "ACTIVE", id: cape.id, name: cape.alias })
        };
        self.capes.into_iter().filter_map(shown).collect()
    }

    fn active_skin(&self) -> Option<&PlayerSkin> {
        self.skins.iter().find(|skin| skin.state == "ACTIVE")
    }
}

fn xbox_refusal(reason: u64) -> ApiError {
    ApiError::local(match reason {
        2148916227 => "xbox-banned",
        2148916233 => "xbox-no-account",
        2148916235 => "xbox-country",
        2148916238 => "xbox-child",
        _ => return rejected()
    })
}

fn post(url: &str, body: Value) -> RequestBuilder {
    CLIENT.post(address(url)).header("Accept", "application/json").json(&body)
}

pub async fn sign_in(microsoft_token: &str) -> Result<MinecraftToken, ApiError> {
    let ticket = format!("d={microsoft_token}");
    let request = post(XBOX_URL, json!({
        "Properties": { "AuthMethod": "RPS", "SiteName": "user.auth.xboxlive.com", "RpsTicket": ticket },
        "RelyingParty": "http://auth.xboxlive.com",
        "TokenType": "JWT"
    }));
    let xbox: Xbox = read(send(request).await?).await?;
    let request = post(XSTS_URL, json!({
        "Properties": { "SandboxId": "RETAIL", "UserTokens": [xbox.token] },
        "RelyingParty": "rp://api.minecraftservices.com/",
        "TokenType": "JWT"
    }));
    let response = send(request).await?;
    if response.status() == StatusCode::UNAUTHORIZED {
        let refusal = response.json::<XboxRefusal>().await.map_err(|_| rejected())?;
        return Err(xbox_refusal(refusal.reason));
    }
    let xsts: Xbox = read(response).await?;
    let user = xsts.display_claims.xui.first().ok_or_else(rejected)?;
    let identity = format!("XBL3.0 x={};{}", user.uhs, xsts.token);
    let response = send(post(SIGN_IN_URL, json!({ "identityToken": identity }))).await?;
    if response.status() == StatusCode::FORBIDDEN {
        return Err(ApiError::local("microsoft-unavailable"));
    }
    read(response).await
}

pub async fn player(token: &str) -> Result<Player, ApiError> {
    let response = send(CLIENT.get(address(PROFILE_URL)).bearer_auth(token)).await?;
    if response.status() == StatusCode::NOT_FOUND {
        return Err(ApiError::local("minecraft-not-owned"));
    }
    read(response).await
}

pub async fn join(token: &str, player: &Player, server_id: &str) -> Result<(), ApiError> {
    let body = json!({ "accessToken": token, "selectedProfile": player.id, "serverId": server_id });
    let response = send(post(JOIN_URL, body)).await?;
    if response.status().is_success() { Ok(()) } else { Err(ApiError::local("minecraft-refused")) }
}

pub async fn wear_skin(token: &str, image: Vec<u8>, model: Model) -> Result<Option<Skin>, ApiError> {
    let picture = Part::bytes(image).file_name("skin.png").mime_str("image/png").map_err(|_| rejected())?;
    let form = Form::new().text("variant", model.name()).part("file", picture);
    let response = send(CLIENT.post(address(SKINS_URL)).bearer_auth(token).multipart(form)).await?;
    if !response.status().is_success() {
        return Err(ApiError::local("skin-refused"));
    }
    Ok(response.json::<Player>().await.ok().and_then(|player| player.worn()))
}

pub async fn wear_cape(token: &str, id: Option<&str>) -> Result<(), ApiError> {
    let request = match id {
        Some(id) => CLIENT.put(address(CAPE_URL)).json(&json!({ "capeId": id })),
        None => CLIENT.delete(address(CAPE_URL))
    };
    let response = send(request.bearer_auth(token)).await?;
    if response.status().is_success() { Ok(()) } else { Err(ApiError::local("cape-refused")) }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn shows_the_skin_a_player_wears() {
        let url = "https://textures.minecraft.net/texture/ab12";
        let skins = json!([{ "state": "INACTIVE", "url": "x" }, { "state": "ACTIVE", "url": url, "variant": "SLIM" }]);
        let player: Player = serde_json::from_value(json!({ "id": "1", "name": "Notch", "skins": skins })).unwrap();
        assert_eq!(player.skin_url().as_deref(), Some(url));
        assert_eq!(player.worn(), Some(Skin { id: "ab12".into(), model: Some(Model::Slim) }));
    }

    #[test]
    fn shows_only_capes_from_minecraft() {
        let capes = json!([
            { "id": "1", "state": "ACTIVE", "url": "http://textures.minecraft.net/texture/ab12", "alias": "Migrator" },
            { "id": "2", "state": "INACTIVE", "url": "https://example.com/ab12", "alias": "Vanilla" }
        ]);
        let player: Player = serde_json::from_value(json!({ "id": "1", "name": "Notch", "capes": capes })).unwrap();
        let url = "https://textures.minecraft.net/texture/ab12".into();
        assert_eq!(player.capes(), [Cape { id: "1".into(), name: Some("Migrator".into()), url, is_worn: true }]);
    }

    #[test]
    fn tells_apart_why_xbox_refused() {
        assert_eq!(xbox_refusal(2148916233).code, "xbox-no-account");
        assert_eq!(xbox_refusal(2148916238).code, "xbox-child");
        assert_eq!(xbox_refusal(1).code, "microsoft-rejected");
    }
}