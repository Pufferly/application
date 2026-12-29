use super::{LOADERS, Source, curseforge, modrinth};
use crate::backend::api::ApiError;
use crate::minecraft::versions::is_version;
use serde::{Deserialize, Serialize};
use tauri::AppHandle;

pub const PAGE_SIZE: usize = 20;
const LONGEST_TEXT: usize = 100;
const LAST_PAGE: usize = 500;

#[derive(Clone, Copy, Deserialize, Serialize)]
#[serde(rename_all = "kebab-case")]
pub enum Sort {
    Popular,
    Updated,
    Newest
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Search {
    source: Source,
    pub text: String,
    pub minecraft_version: Option<String>,
    pub loader: Option<String>,
    pub sort: Sort,
    pub page: usize
}

#[derive(Debug, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CatalogPack {
    pub source: Source,
    pub slug: String,
    pub url: String,
    pub title: String,
    pub author: String,
    pub description: String,
    pub icon: Option<String>,
    pub downloads: u64,
    pub updated_at: String,
    pub loaders: Vec<&'static str>,
    pub minecraft_version: Option<String>
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CatalogPage {
    pub packs: Vec<CatalogPack>,
    pub has_more: bool
}

impl Search {
    fn is_right(&self) -> bool {
        self.text.chars().count() <= LONGEST_TEXT
            && self.page < LAST_PAGE
            && self.minecraft_version.as_deref().is_none_or(is_version)
            && self.loader.as_deref().is_none_or(|loader| LOADERS.iter().any(|(id, _)| *id == loader))
    }
}

#[tauri::command]
pub async fn search_packs(app: AppHandle, search: Search) -> Result<CatalogPage, ApiError> {
    if !search.is_right() {
        return Err(ApiError::local("invalid-input"));
    }
    match search.source {
        Source::Modrinth => modrinth::search(&search).await,
        Source::Curseforge => curseforge::search(&app, &search).await
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn refuses_what_was_not_offered() {
        let is_right = |version: Option<&str>, loader: Option<&str>, page: usize| {
            let search = json!({ "source": "curseforge", "text": "", "minecraftVersion": version, "loader": loader, "sort": "newest", "page": page });
            serde_json::from_value::<Search>(search).unwrap().is_right()
        };
        assert!(is_right(Some("1.21.1"), Some("quilt"), 499));
        assert!(!is_right(Some("1\"]"), None, 0));
        assert!(!is_right(None, Some("vanilla"), 0));
        assert!(!is_right(None, None, 500));
    }
}