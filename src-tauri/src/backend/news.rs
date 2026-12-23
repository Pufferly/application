use super::api::{self, ApiError};
use serde::{Deserialize, Serialize};

#[derive(Deserialize, Serialize)]
pub struct News {
    slug: String,
    version: Option<String>,
    summary: String
}

#[derive(Deserialize)]
struct NewsPage {
    news: Vec<News>
}

#[tauri::command]
pub async fn get_latest_update(locale: String) -> Result<Option<News>, ApiError> {
    let page: NewsPage = api::get(&format!("news?locale={locale}&kind=update"), None).await?;
    Ok(page.news.into_iter().next())
}