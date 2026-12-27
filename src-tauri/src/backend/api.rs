use super::{CLIENT, ConnectionError};
use base64::Engine;
use base64::prelude::BASE64_STANDARD;
use reqwest::header::CONTENT_TYPE;
use reqwest::{Method, Response, StatusCode};
use serde::de::DeserializeOwned;
use serde::{Deserialize, Serialize};
use serde_json::{Map, Value};
use std::time::Duration;

const ANSWER_LIMIT: Duration = Duration::from_secs(15);
const IMAGE_TYPES: [&str; 4] = ["image/png", "image/jpeg", "image/webp", "image/x-icon"];

#[derive(Clone, Debug, PartialEq, Deserialize, Serialize)]
pub struct ApiError {
    pub code: String,
    #[serde(flatten)]
    pub details: Map<String, Value>
}

impl ApiError {
    pub fn local(code: &str) -> Self {
        Self { code: code.into(), details: Map::new() }
    }

    fn server_unavailable() -> Self {
        Self { code: "server-unavailable".into(), details: Map::new() }
    }

    pub fn ends_session(&self) -> bool {
        matches!(self.code.as_str(), "unauthorized" | "account-blocked")
    }
}

impl From<ConnectionError> for ApiError {
    fn from(error: ConnectionError) -> Self {
        match error {
            ConnectionError::NoConnection => Self { code: "no-connection".into(), details: Map::new() },
            ConnectionError::ServerUnavailable => Self::server_unavailable()
        }
    }
}

fn problem(status: StatusCode, text: &[u8]) -> ApiError {
    if status.is_server_error() && status != StatusCode::SERVICE_UNAVAILABLE {
        return ApiError::server_unavailable();
    }
    serde_json::from_slice(text).unwrap_or_else(|_| ApiError::server_unavailable())
}

async fn send(method: Method, path: &str, token: Option<&str>, body: Option<Value>) -> Result<Response, ApiError> {
    let mut request = CLIENT.request(method, format!("{}/api/v1/{path}", super::url())).timeout(ANSWER_LIMIT);
    if let Some(token) = token {
        request = request.bearer_auth(token);
    }
    if let Some(body) = body {
        request = request.json(&body);
    }
    let Ok(response) = request.send().await else {
        return Err(super::check().await.map_or_else(ApiError::from, |()| ApiError::server_unavailable()));
    };
    let status = response.status();
    if status.is_success() {
        return Ok(response);
    }
    Err(problem(status, &response.bytes().await.unwrap_or_default()))
}

pub async fn get<T: DeserializeOwned>(path: &str, token: Option<&str>) -> Result<T, ApiError> {
    let response = send(Method::GET, path, token, None).await?;
    response.json().await.map_err(|_| ApiError::server_unavailable())
}

pub async fn image(path: &str) -> Result<String, ApiError> {
    let response = send(Method::GET, path, None, None).await?;
    let kind = response.headers().get(CONTENT_TYPE).and_then(|kind| kind.to_str().ok()).unwrap_or_default().to_owned();
    let content = response.bytes().await.map_err(|_| ApiError::server_unavailable())?;
    if !IMAGE_TYPES.contains(&kind.as_str()) {
        return Err(ApiError::server_unavailable());
    }
    Ok(format!("data:{kind};base64,{}", BASE64_STANDARD.encode(content)))
}

async fn answer<T: DeserializeOwned>(path: &str, token: Option<&str>, body: Value) -> Result<T, ApiError> {
    let response = send(Method::POST, path, token, Some(body)).await?;
    response.json().await.map_err(|_| ApiError::server_unavailable())
}

pub async fn post<T: DeserializeOwned>(path: &str, body: Value) -> Result<T, ApiError> {
    answer(path, None, body).await
}

pub async fn post_signed<T: DeserializeOwned>(path: &str, token: &str, body: Value) -> Result<T, ApiError> {
    answer(path, Some(token), body).await
}

pub async fn tell(path: &str, body: Value) -> Result<(), ApiError> {
    send(Method::POST, path, None, Some(body)).await.map(|_| ())
}

pub async fn notify(path: &str, token: &str) -> Result<(), ApiError> {
    send(Method::POST, path, Some(token), None).await.map(|_| ())
}

pub async fn change(method: Method, path: &str, token: &str) -> Result<(), ApiError> {
    send(method, path, Some(token), None).await.map(|_| ())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn keeps_what_the_server_explains() {
        let error = problem(StatusCode::TOO_MANY_REQUESTS, br#"{"code":"too-many-attempts","retryAfter":90}"#);
        assert_eq!((error.code.as_str(), &error.details["retryAfter"]), ("too-many-attempts", &Value::from(90)));
        assert_eq!(serde_json::to_string(&error).unwrap(), r#"{"code":"too-many-attempts","retryAfter":90}"#);
        assert_eq!(problem(StatusCode::SERVICE_UNAVAILABLE, br#"{"code":"maintenance"}"#).code, "maintenance");
    }

    #[test]
    fn hides_answers_that_say_nothing() {
        assert_eq!(problem(StatusCode::BAD_GATEWAY, b"<html>"), ApiError::server_unavailable());
        assert_eq!(problem(StatusCode::INTERNAL_SERVER_ERROR, br#"{"code":"internal-error"}"#), ApiError::server_unavailable());
    }

    #[test]
    fn a_lost_server_does_not_end_the_session() {
        assert!(problem(StatusCode::UNAUTHORIZED, br#"{"code":"unauthorized"}"#).ends_session());
        assert!(problem(StatusCode::FORBIDDEN, br#"{"code":"account-blocked","until":null}"#).ends_session());
        assert!(!ApiError::server_unavailable().ends_session());
    }
}