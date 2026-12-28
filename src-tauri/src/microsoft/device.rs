use super::{CLIENT_ID, address, read, rejected, send};
use crate::backend::CLIENT;
use crate::backend::api::ApiError;
use base64::Engine;
use base64::prelude::BASE64_URL_SAFE_NO_PAD;
use reqwest::StatusCode;
use serde::Deserialize;
use std::time::Duration;
use tokio::time::{Instant, sleep};

const CODE_URL: &str = "https://login.microsoftonline.com/consumers/oauth2/v2.0/devicecode";
const TOKEN_URL: &str = "https://login.microsoftonline.com/consumers/oauth2/v2.0/token";
const SCOPE: &str = "XboxLive.signin offline_access openid email";
const GRANT_TYPE: &str = "urn:ietf:params:oauth:grant-type:device_code";
const SLOW_DOWN: Duration = Duration::from_secs(5);

#[derive(Clone, Deserialize)]
pub struct DeviceCode {
    device_code: String,
    pub user_code: String,
    expires_in: u64,
    interval: u64
}

#[derive(Clone, Deserialize)]
pub struct Tokens {
    pub access_token: String,
    pub refresh_token: Option<String>,
    id_token: Option<String>
}

#[derive(Deserialize)]
struct Claims {
    email: Option<String>
}

#[derive(Deserialize)]
struct Refusal {
    error: String
}

impl Tokens {
    pub fn email(&self) -> Option<String> {
        let claims = self.id_token.as_deref()?.split(".").nth(1)?;
        let claims = BASE64_URL_SAFE_NO_PAD.decode(claims).ok()?;
        serde_json::from_slice::<Claims>(&claims).ok()?.email
    }
}

pub async fn request() -> Result<DeviceCode, ApiError> {
    let form = [("client_id", CLIENT_ID), ("scope", SCOPE)];
    read(send(CLIENT.post(address(CODE_URL)).form(&form)).await?).await
}

pub async fn refresh(refresh_token: &str) -> Result<Tokens, ApiError> {
    let form = [("grant_type", "refresh_token"), ("client_id", CLIENT_ID), ("scope", SCOPE), ("refresh_token", refresh_token)];
    read(send(CLIENT.post(address(TOKEN_URL)).form(&form)).await?).await
}

pub async fn wait(device: &DeviceCode) -> Result<Tokens, ApiError> {
    let form = [("grant_type", GRANT_TYPE), ("client_id", CLIENT_ID), ("device_code", &device.device_code)];
    let deadline = Instant::now() + Duration::from_secs(device.expires_in);
    let mut pause = Duration::from_secs(device.interval.max(1));
    while Instant::now() < deadline {
        sleep(pause).await;
        let Ok(response) = send(CLIENT.post(address(TOKEN_URL)).form(&form)).await else { continue };
        if response.status() != StatusCode::BAD_REQUEST {
            return read(response).await;
        }
        let refusal = response.json::<Refusal>().await.map_err(|_| rejected())?;
        match refusal.error.as_str() {
            "authorization_pending" => {}
            "slow_down" => pause += SLOW_DOWN,
            "authorization_declined" => return Err(ApiError::local("microsoft-declined")),
            "expired_token" => break,
            _ => return Err(rejected())
        }
    }
    Err(ApiError::local("microsoft-expired"))
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    fn email_from(id_token: Option<String>) -> Option<String> {
        Tokens { access_token: String::new(), refresh_token: None, id_token }.email()
    }

    #[test]
    fn finds_the_email_when_microsoft_gives_it() {
        let encode = |claims: serde_json::Value| BASE64_URL_SAFE_NO_PAD.encode(claims.to_string());
        let token = |claims| Some(format!("e30.{}.x", encode(claims)));
        assert_eq!(email_from(token(json!({ "email": "a@b.c" }))).as_deref(), Some("a@b.c"));
        assert_eq!(email_from(token(json!({ "sub": "1" }))), None);
        assert_eq!(email_from(Some("broken".into())), None);
        assert_eq!(email_from(None), None);
    }
}