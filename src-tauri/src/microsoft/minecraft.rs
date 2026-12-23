use super::{address, read, rejected, send};
use crate::backend::CLIENT;
use crate::backend::api::ApiError;
use reqwest::{RequestBuilder, StatusCode};
use serde::Deserialize;
use serde_json::{Value, json};

const XBOX_URL: &str = "https://user.auth.xboxlive.com/user/authenticate";
const XSTS_URL: &str = "https://xsts.auth.xboxlive.com/xsts/authorize";
const SIGN_IN_URL: &str = "https://api.minecraftservices.com/authentication/login_with_xbox";
const PROFILE_URL: &str = "https://api.minecraftservices.com/minecraft/profile";
const JOIN_URL: &str = "https://sessionserver.mojang.com/session/minecraft/join";
const TEXTURES: &str = "textures.minecraft.net/texture/";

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
struct MinecraftToken {
    access_token: String
}

#[derive(Deserialize)]
struct Skin {
    state: String,
    url: String
}

#[derive(Deserialize)]
pub struct Player {
    id: String,
    pub name: String,
    #[serde(default)]
    skins: Vec<Skin>
}

impl Player {
    pub fn skin_url(&self) -> Option<String> {
        let skin = self.skins.iter().find(|skin| skin.state == "ACTIVE")?;
        let (_, texture) = skin.url.split_once(TEXTURES)?;
        let is_texture = texture.chars().all(|char| char.is_ascii_hexdigit());
        is_texture.then(|| format!("https://{TEXTURES}{texture}"))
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

pub async fn sign_in(microsoft_token: &str) -> Result<String, ApiError> {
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
    Ok(read::<MinecraftToken>(response).await?.access_token)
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

#[cfg(test)]
mod tests {
    use super::*;

    fn skin_url(url: &str) -> Option<String> {
        let skins = json!([{ "state": "INACTIVE", "url": "x" }, { "state": "ACTIVE", "url": url }]);
        serde_json::from_value::<Player>(json!({ "id": "1", "name": "Notch", "skins": skins })).unwrap().skin_url()
    }

    #[test]
    fn shows_only_skins_from_minecraft() {
        let safe = Some("https://textures.minecraft.net/texture/ab12".to_string());
        assert_eq!(skin_url("http://textures.minecraft.net/texture/ab12"), safe);
        assert_eq!(skin_url("https://example.com/ab12"), None);
        assert_eq!(skin_url("https://textures.minecraft.net/texture/ab)12"), None);
    }

    #[test]
    fn tells_apart_why_xbox_refused() {
        assert_eq!(xbox_refusal(2148916233).code, "xbox-no-account");
        assert_eq!(xbox_refusal(2148916238).code, "xbox-child");
        assert_eq!(xbox_refusal(1).code, "microsoft-rejected");
    }
}