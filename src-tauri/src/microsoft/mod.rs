mod default_skin;
mod device;
pub mod minecraft;
pub mod session;
pub mod sign_in;
pub mod skin;

use crate::backend;
use crate::backend::api::ApiError;
use reqwest::{RequestBuilder, Response, StatusCode};
use serde::de::DeserializeOwned;
use std::time::Duration;

const CLIENT_ID: &str = "d140a30c-2eba-4c35-89ba-ecb03059eb3c";
const ANSWER_LIMIT: Duration = Duration::from_secs(15);

fn test_server() -> Option<String> {
    if cfg!(debug_assertions) { std::env::var("PUFFERLY_MICROSOFT_URL").ok() } else { None }
}

fn address(url: &str) -> String {
    match test_server() {
        Some(server) => url.replacen("https:/", &server, 1),
        None => url.into()
    }
}

fn rejected() -> ApiError {
    ApiError::local("microsoft-rejected")
}

fn is_down(status: StatusCode) -> bool {
    status.is_server_error() || status == StatusCode::TOO_MANY_REQUESTS
}

async fn send(request: RequestBuilder) -> Result<Response, ApiError> {
    let down = || ApiError::local("microsoft-down");
    match request.timeout(ANSWER_LIMIT).send().await {
        Ok(response) if is_down(response.status()) => Err(down()),
        Ok(response) => Ok(response),
        Err(_) => Err(match backend::check().await {
            Err(error @ backend::ConnectionError::NoConnection) => error.into(),
            _ => down()
        })
    }
}

async fn read<T: DeserializeOwned>(response: Response) -> Result<T, ApiError> {
    if !response.status().is_success() {
        return Err(rejected());
    }
    response.json().await.map_err(|_| rejected())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_busy_service_is_not_a_refusal() {
        assert!(is_down(StatusCode::SERVICE_UNAVAILABLE));
        assert!(is_down(StatusCode::TOO_MANY_REQUESTS));
        assert!(!is_down(StatusCode::FORBIDDEN));
    }
}