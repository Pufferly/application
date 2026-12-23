use super::api::{self, ApiError};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

const IMAGES_PATH: &str = "/api/v1/news/images/";

#[derive(Clone, Copy, Deserialize, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum NewsKind {
    Update,
    Event,
    Important
}

impl NewsKind {
    fn name(self) -> &'static str {
        match self {
            Self::Update => "update",
            Self::Event => "event",
            Self::Important => "important"
        }
    }
}

#[derive(Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct NewsCard {
    slug: String,
    kind: NewsKind,
    version: Option<String>,
    image: Option<String>,
    published_at: String,
    locale: String,
    title: String,
    summary: String
}

#[derive(Deserialize, Serialize)]
pub struct NewsArticle {
    #[serde(flatten)]
    card: NewsCard,
    text: String
}

#[derive(Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct NewsPage {
    news: Vec<NewsCard>,
    has_more: bool
}

fn is_slug(slug: &str) -> bool {
    !slug.is_empty() && slug.bytes().all(|byte| byte.is_ascii_lowercase() || byte.is_ascii_digit() || byte == b'-')
}

fn image_id(path: &str) -> Option<Uuid> {
    path.strip_prefix(IMAGES_PATH)?.parse().ok()
}

async fn page(locale: &str, kind: Option<NewsKind>, page: u16) -> Result<NewsPage, ApiError> {
    let kind = kind.map(|kind| format!("&kind={}", kind.name())).unwrap_or_default();
    api::get(&format!("news?locale={locale}&page={page}{kind}"), None).await
}

#[tauri::command]
pub async fn get_latest_update(locale: String) -> Result<Option<NewsCard>, ApiError> {
    Ok(page(&locale, Some(NewsKind::Update), 1).await?.news.into_iter().next())
}

#[tauri::command]
pub async fn get_news(locale: String, kind: Option<NewsKind>, number: u16) -> Result<NewsPage, ApiError> {
    page(&locale, kind, number).await
}

#[tauri::command]
pub async fn get_news_article(slug: String, locale: String) -> Result<NewsArticle, ApiError> {
    if !is_slug(&slug) {
        return Err(ApiError::local("not-found"));
    }
    api::get(&format!("news/{slug}?locale={locale}"), None).await
}

#[tauri::command]
pub async fn get_news_image(path: String) -> Result<String, ApiError> {
    let id = image_id(&path).ok_or_else(|| ApiError::local("not-found"))?;
    api::image(&format!("news/images/{id}")).await
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn asks_only_for_news() {
        assert!(is_slug("update-1-0-0"));
        assert!(!is_slug("../me") && !is_slug("a?b") && !is_slug(""));
        assert!(image_id("/api/v1/news/images/7f3c1b1e-54a5-4a63-9a53-0b1f6f0c9d11").is_some());
        assert!(image_id("/api/v1/me").is_none() && image_id("/api/v1/news/images/../../me").is_none());
    }
}