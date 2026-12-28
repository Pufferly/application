use crate::application::storage::launcher::language::Language;
use crate::application::storage::saved::Saved;
use crate::backend::api::{self, ApiError};
use crate::backend::images::ServerImages;
use crate::backend::live::Live;
use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Manager};

const IMAGES: ServerImages = ServerImages::of("news/images");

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
    !slug.is_empty() && slug.bytes().all(|byte| byte.is_ascii_lowercase() || byte.is_ascii_digit() || b"-".contains(&byte))
}

fn first_page(locale: Language) -> Saved<NewsPage> {
    Saved::file(match locale {
        Language::En => "news/en.json",
        Language::Ru => "news/ru.json",
        Language::Uk => "news/uk.json"
    })
}

fn saved_page(app: &AppHandle, locale: Language, kind: Option<NewsKind>) -> Option<NewsPage> {
    let mut page = first_page(locale).read(app)?;
    page.news.retain(|card| kind.is_none_or(|kind| card.kind == kind));
    Some(NewsPage { notice: None, has_more: false, ..page })
}

fn keep(app: &AppHandle, locale: Language, page: &NewsPage) {
    first_page(locale).save(app, page);
    IMAGES.keep_only(app, page.news.iter().filter_map(|card| IMAGES.id_of(card.image.as_deref()?)).collect());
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

#[tauri::command]
pub async fn get_latest_news(app: AppHandle, locale: Language) -> Result<Option<NewsCard>, ApiError> {
    Ok(load(&app, locale, None, 1).await?.news.into_iter().next())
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
    IMAGES.load_path(&app, &path).await
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn asks_only_for_news() {
        assert!(is_slug("update-1-0-0"));
        assert!(!is_slug("../me") && !is_slug("a?b") && !is_slug(""));
    }
}