use super::popular::Pack;
use super::search::{CatalogPack, CatalogPage, Search};
use super::{Source, is_image_on, is_slug, loaders_of, newest};
use crate::backend::api::{self, ApiError, GUEST};
use reqwest::Url;
use serde::Deserialize;
use tauri::AppHandle;

const PACK_URL: &str = "https://www.curseforge.com/minecraft/modpacks/";
const IMAGE_HOST: &str = "media.forgecdn.net";
const SEARCH_PATH: &str = "curseforge/packs";
const POPULAR_PATH: &str = "curseforge/packs/popular";

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Found {
    slug: String,
    title: String,
    author: String,
    description: String,
    icon: Option<String>,
    picture: Option<String>,
    downloads: u64,
    updated_at: String,
    loaders: Vec<String>,
    minecraft_versions: Vec<String>
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct FoundPage {
    packs: Vec<Found>,
    has_more: bool
}

fn is_image(url: &str) -> bool {
    is_image_on(IMAGE_HOST, url)
}

impl Found {
    fn into_pack(self) -> Option<Pack> {
        let picture = self.picture.filter(|url| is_image(url));
        let is_icon = picture.is_none();
        is_slug(&self.slug).then(|| Pack {
            source: Source::Curseforge,
            url: format!("{PACK_URL}{}", self.slug),
            slug: self.slug,
            title: self.title,
            description: self.description,
            image: picture.or(self.icon.filter(|url| is_image(url))),
            is_icon,
            loader: loaders_of(&self.loaders).next().map(|(_, name)| name.into()),
            minecraft_version: newest(self.minecraft_versions)
        })
    }

    fn into_catalog(self, wanted: Option<&str>) -> Option<CatalogPack> {
        is_slug(&self.slug).then(|| CatalogPack {
            source: Source::Curseforge,
            url: format!("{PACK_URL}{}", self.slug),
            slug: self.slug,
            title: self.title,
            author: self.author,
            description: self.description,
            icon: self.icon.filter(|url| is_image(url)),
            downloads: self.downloads,
            updated_at: self.updated_at,
            loaders: loaders_of(&self.loaders).map(|(id, _)| id).collect(),
            minecraft_version: wanted.map(String::from).or_else(|| newest(self.minecraft_versions))
        })
    }
}

fn path_of(search: &Search) -> String {
    let mut url = Url::parse("https://localhost").expect("the address is right");
    let sort = serde_json::to_value(search.sort).ok();
    let page = search.page.to_string();
    let chosen = [
        ("text", Some(search.text.trim())),
        ("minecraftVersion", search.minecraft_version.as_deref()),
        ("loader", search.loader.as_deref()),
        ("sort", sort.as_ref().and_then(|sort| sort.as_str())),
        ("page", Some(page.as_str()))
    ];
    url.query_pairs_mut().extend_pairs(chosen.into_iter().filter_map(|(name, value)| Some((name, value?))));
    format!("{SEARCH_PATH}?{}", url.query().unwrap_or_default())
}

pub async fn popular() -> Result<Vec<Pack>, ApiError> {
    let found: Vec<Found> = GUEST.get(POPULAR_PATH).await?;
    Ok(found.into_iter().filter_map(Found::into_pack).collect())
}

pub async fn search(app: &AppHandle, search: &Search) -> Result<CatalogPage, ApiError> {
    let found: FoundPage = api::player(app).await?.get(&path_of(search)).await?;
    let wanted = search.minecraft_version.as_deref();
    Ok(CatalogPage { has_more: found.has_more, packs: found.packs.into_iter().filter_map(|pack| pack.into_catalog(wanted)).collect() })
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::{Value, json};

    fn found(change: Value) -> Found {
        let mut pack = json!({
            "slug": "atm", "title": "ATM", "author": "Team", "description": "x", "icon": "https://media.forgecdn.net/a.png", "picture": "https://media.forgecdn.net/b.png",
            "downloads": 5, "updatedAt": "2026-12-19T10:32:34.997Z", "loaders": ["neoforge", "fabric"], "minecraftVersions": ["1.20.1", "1.21.1"]
        });
        pack.as_object_mut().unwrap().extend(change.as_object().unwrap().clone());
        serde_json::from_value(pack).unwrap()
    }

    #[test]
    fn takes_only_what_the_card_can_show() {
        let shown = found(json!({})).into_pack().unwrap();
        assert_eq!((shown.image.as_deref(), shown.is_icon), (Some("https://media.forgecdn.net/b.png"), false));
        assert_eq!((shown.loader.as_deref(), shown.minecraft_version.as_deref()), (Some("Fabric"), Some("1.21.1")));
        let bare = found(json!({ "picture": "https://example.com/b.png" })).into_pack().unwrap();
        assert_eq!((bare.image.as_deref(), bare.is_icon), (Some("https://media.forgecdn.net/a.png"), true));
        assert_eq!(found(json!({ "slug": "../mods" })).into_catalog(None), None);
        let chosen = found(json!({})).into_catalog(Some("1.20.1")).unwrap();
        assert_eq!((chosen.loaders, chosen.minecraft_version.as_deref()), (vec!["fabric", "neoforge"], Some("1.20.1")));
    }

    #[test]
    fn asks_the_server_for_what_was_chosen() {
        let path = |search: Value| path_of(&serde_json::from_value(search).unwrap());
        let chosen = json!({ "source": "curseforge", "text": " sky & sea ", "minecraftVersion": "1.21.1", "loader": "fabric", "sort": "updated", "page": 2 });
        assert_eq!(path(chosen), "curseforge/packs?text=sky+%26+sea&minecraftVersion=1.21.1&loader=fabric&sort=updated&page=2");
        let all = json!({ "source": "curseforge", "text": "", "minecraftVersion": null, "loader": null, "sort": "popular", "page": 0 });
        assert_eq!(path(all), "curseforge/packs?text=&sort=popular&page=0");
    }
}