use super::api::{self, ApiError};
use super::live::Live;
use crate::application::storage::language::Language;
use crate::application::storage::news::SavedNews;
use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Manager, async_runtime};
use uuid::Uuid;

const IMAGES_PATH: &str = "/api/v1/news/images/";

#[derive(Clone, Copy, PartialEq, Deserialize, Serialize)]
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
    summary: String,
    text: String
}

#[derive(Deserialize, Serialize)]
pub struct NewsNotice {
    slug: String,
    locale: String,
    title: String,
    summary: String
}

#[derive(Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct NewsPage {
    notice: Option<NewsNotice>,
    news: Vec<NewsCard>,
    has_more: bool
}

fn is_slug(slug: &str) -> bool {
    !slug.is_empty() && slug.bytes().all(|byte| byte.is_ascii_lowercase() || byte.is_ascii_digit() || byte == b'-')
}

fn image_id(path: &str) -> Option<Uuid> {
    path.strip_prefix(IMAGES_PATH)?.parse().ok()
}

fn saved_page(app: &AppHandle, locale: Language, kind: Option<NewsKind>) -> Option<NewsPage> {
    let mut page: NewsPage = SavedNews::of(app)?.page(locale)?;
    page.news.retain(|card| kind.is_none_or(|kind| card.kind == kind));
    Some(NewsPage { notice: None, has_more: false, ..page })
}

async fn load_image(app: &AppHandle, id: Uuid) -> Result<String, ApiError> {
    let saved = SavedNews::of(app);
    if let Some(image) = saved.as_ref().and_then(|saved| saved.image(id)) {
        return Ok(image);
    }
    let image = api::image(&format!("news/images/{id}")).await?;
    if let Some(saved) = saved {
        saved.save_image(id, &image);
    }
    Ok(image)
}

fn keep(app: &AppHandle, locale: Language, page: &NewsPage) {
    let Some(saved) = SavedNews::of(app) else { return };
    let images: Vec<Uuid> = page.news.iter().filter_map(|card| image_id(card.image.as_deref()?)).collect();
    saved.save_page(locale, page);
    saved.keep_images(&images);
    let app = app.clone();
    async_runtime::spawn(async move {
        for id in images {
            let _ = load_image(&app, id).await;
        }
    });
}

async fn load(app: &AppHandle, locale: Language, kind: Option<NewsKind>, number: u16) -> Result<NewsPage, ApiError> {
    let saved = || if number == 1 { saved_page(app, locale, kind) } else { None };
    if app.state::<Live>().state().status.is_offline() && let Some(page) = saved() {
        return Ok(page);
    }
    let filter = kind.map(|kind| format!("&kind={}", kind.name())).unwrap_or_default();
    match api::get(&format!("news?locale={}&page={number}&texts=1{filter}", locale.code()), None).await {
        Ok(page) => {
            if number == 1 && kind.is_none() {
                keep(app, locale, &page);
            }
            Ok(page)
        }
        Err(error) => saved().ok_or(error)
    }
}

fn latest_update(page: NewsPage) -> Option<NewsCard> {
    page.news.into_iter().find(|card| card.kind == NewsKind::Update)
}

#[tauri::command]
pub async fn get_latest_update(app: AppHandle, locale: Language) -> Result<Option<NewsCard>, ApiError> {
    let page = load(&app, locale, None, 1).await?;
    let has_more = page.has_more;
    match latest_update(page) {
        None if has_more => load(&app, locale, Some(NewsKind::Update), 1).await.map(latest_update),
        update => Ok(update)
    }
}

#[tauri::command]
pub async fn get_news(app: AppHandle, locale: Language, kind: Option<NewsKind>, number: u16) -> Result<NewsPage, ApiError> {
    load(&app, locale, kind, number).await
}

#[tauri::command]
pub async fn get_news_article(app: AppHandle, slug: String, locale: Language) -> Result<NewsCard, ApiError> {
    if !is_slug(&slug) {
        return Err(ApiError::local("not-found"));
    }
    let saved = || saved_page(&app, locale, None)?.news.into_iter().find(|card| card.slug == slug);
    if app.state::<Live>().state().status.is_offline() && let Some(card) = saved() {
        return Ok(card);
    }
    match api::get(&format!("news/{slug}?locale={}", locale.code()), None).await {
        Err(error) if error.code != "not-found" => saved().ok_or(error),
        answer => answer
    }
}

#[tauri::command]
pub async fn get_news_image(app: AppHandle, path: String) -> Result<String, ApiError> {
    let id = image_id(&path).ok_or_else(|| ApiError::local("not-found"))?;
    load_image(&app, id).await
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