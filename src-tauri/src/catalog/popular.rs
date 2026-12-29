use super::{Source, curseforge, modrinth};
use crate::application::storage::saved::Saved;
use crate::backend::api::ApiError;
use serde::{Deserialize, Serialize};
use std::time::Duration;
use tauri::AppHandle;
use tokio::time::timeout;

const SAVED_PACKS: Saved<Vec<Pack>> = Saved::file("popular-packs.json");
const CURSEFORGE_LIMIT: Duration = Duration::from_secs(5);

#[derive(Debug, PartialEq, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Pack {
    #[serde(default)]
    pub source: Source,
    pub slug: String,
    pub url: String,
    pub title: String,
    pub description: String,
    pub image: Option<String>,
    pub is_icon: bool,
    pub loader: Option<String>,
    pub minecraft_version: Option<String>
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PopularPacks {
    packs: Vec<Pack>,
    is_fresh: bool
}

impl Pack {
    fn is_same(&self, other: &Pack) -> bool {
        let letters = |title: &str| title.chars().filter(|letter| letter.is_alphanumeric()).flat_map(char::to_lowercase).collect::<String>();
        self.slug == other.slug || letters(&self.title) == letters(&other.title)
    }
}

fn mixed(modrinth: Vec<Pack>, curseforge: Vec<Pack>) -> Vec<Pack> {
    let mut others: Vec<_> = curseforge.into_iter().filter(|pack| !modrinth.iter().any(|known| known.is_same(pack))).collect();
    let rest = others.split_off(modrinth.len().min(others.len()));
    let mut others = others.into_iter();
    modrinth.into_iter().flat_map(|pack| [Some(pack), others.next()]).flatten().chain(rest).collect()
}

#[tauri::command]
pub async fn get_popular_packs(app: AppHandle) -> Result<PopularPacks, ApiError> {
    let (modrinth, curseforge) = tokio::join!(modrinth::popular(), timeout(CURSEFORGE_LIMIT, curseforge::popular()));
    let curseforge = curseforge.ok().and_then(Result::ok);
    if let Ok(packs) = &modrinth {
        SAVED_PACKS.save(&app, packs);
    }
    let is_fresh = modrinth.is_ok() && curseforge.is_some();
    let known = modrinth.ok().or_else(|| SAVED_PACKS.read(&app)).unwrap_or_default();
    let packs = mixed(known, curseforge.unwrap_or_default());
    if packs.is_empty() {
        return Err(ApiError::local("catalog-unavailable"));
    }
    Ok(PopularPacks { packs, is_fresh })
}

#[cfg(test)]
mod tests {
    use super::*;

    fn packs(source: Source, titles: &[&str]) -> Vec<Pack> {
        let pack = |title: &&str| Pack {
            source,
            slug: format!("{source:?}-{title}"),
            url: String::new(),
            title: title.to_string(),
            description: String::new(),
            image: None,
            is_icon: true,
            loader: None,
            minecraft_version: None
        };
        titles.iter().map(pack).collect()
    }

    fn titles(modrinth: &[&str], curseforge: &[&str]) -> Vec<String> {
        mixed(packs(Source::Modrinth, modrinth), packs(Source::Curseforge, curseforge)).into_iter().map(|pack| pack.title).collect()
    }

    #[test]
    fn takes_packs_from_both_places_in_turn() {
        assert_eq!(titles(&["a", "b", "c"], &["x", "y"]), ["a", "x", "b", "y", "c"]);
        assert_eq!(titles(&["a"], &["x", "y", "z"]), ["a", "x", "y", "z"]);
        assert_eq!(titles(&[], &["x", "y"]), ["x", "y"]);
        assert_eq!(titles(&["a", "b"], &[]), ["a", "b"]);
    }

    #[test]
    fn shows_a_pack_from_both_places_once() {
        assert_eq!(titles(&["Better MC", "b"], &["BETTER-MC!", "x"]), ["Better MC", "x", "b"]);
    }
}