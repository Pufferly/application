use crate::application::storage::saved::Saved;
use crate::backend::CLIENT;
use crate::backend::api::ApiError;
use crate::minecraft::versions::is_version;
use reqwest::Url;
use serde::{Deserialize, Serialize};
use serde_json::json;
use tauri::AppHandle;

const SEARCH_URL: &str = "https://api.modrinth.com/v2/search";
pub const PACK_URL: &str = "https://modrinth.com/modpack/";
const IMAGE_HOST: &str = "cdn.modrinth.com";
const POPULAR_COUNT: &str = "12";
const POPULAR_PACKS: Saved<Vec<Pack>> = Saved::file("popular-packs.json");
const PAGE_SIZE: usize = 20;
const LONGEST_TEXT: usize = 100;
const LAST_PAGE: usize = 500;
pub const LOADERS: [(&str, &str); 4] = [("fabric", "Fabric"), ("forge", "Forge"), ("neoforge", "NeoForge"), ("quilt", "Quilt")];

#[derive(Deserialize)]
struct SearchPage {
    hits: Vec<Hit>,
    total_hits: usize
}

#[derive(Deserialize)]
struct Hit {
    slug: String,
    title: String,
    description: String,
    #[serde(default)]
    author: String,
    #[serde(default)]
    downloads: u64,
    #[serde(default)]
    date_modified: String,
    icon_url: Option<String>,
    featured_gallery: Option<String>,
    #[serde(default)]
    gallery: Vec<String>,
    #[serde(default)]
    categories: Vec<String>,
    #[serde(default)]
    versions: Vec<String>
}

#[derive(Debug, PartialEq, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Pack {
    slug: String,
    url: String,
    title: String,
    description: String,
    image: Option<String>,
    is_icon: bool,
    loader: Option<String>,
    minecraft_version: Option<String>
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PopularPacks {
    packs: Vec<Pack>,
    is_fresh: bool
}

#[derive(Clone, Copy, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum Sort {
    Popular,
    Updated,
    Newest
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Search {
    text: String,
    minecraft_version: Option<String>,
    loader: Option<String>,
    sort: Sort,
    page: usize
}

#[derive(Debug, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CatalogPack {
    slug: String,
    url: String,
    title: String,
    author: String,
    description: String,
    icon: Option<String>,
    downloads: u64,
    updated_at: String,
    loaders: Vec<&'static str>,
    minecraft_version: Option<String>
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CatalogPage {
    packs: Vec<CatalogPack>,
    has_more: bool
}

pub fn is_image(url: &str) -> bool {
    Url::parse(url).is_ok_and(|url| url.scheme() == "https" && url.host_str() == Some(IMAGE_HOST))
}

pub fn is_slug(slug: &str) -> bool {
    !slug.is_empty() && slug.bytes().all(|byte| byte.is_ascii_alphanumeric() || b"-_.!+()'".contains(&byte))
}

fn release_of(version: &str) -> Option<Vec<u32>> {
    version.split(".").map(|part| part.parse().ok()).collect()
}

pub fn newest(versions: Vec<String>) -> Option<String> {
    versions.into_iter().filter_map(|version| Some((release_of(&version)?, version))).max().map(|(_, version)| version)
}

impl Hit {
    fn into_pack(self) -> Option<Pack> {
        let picture = self.featured_gallery.into_iter().chain(self.gallery).find(|url| is_image(url));
        let is_icon = picture.is_none();
        let loader = LOADERS.iter().find(|(id, _)| self.categories.iter().any(|category| category == id));
        is_slug(&self.slug).then(|| Pack {
            url: format!("{PACK_URL}{}", self.slug),
            slug: self.slug,
            title: self.title,
            description: self.description,
            image: picture.or(self.icon_url.filter(|url| is_image(url))),
            is_icon,
            loader: loader.map(|(_, name)| name.to_string()),
            minecraft_version: newest(self.versions)
        })
    }

    fn into_catalog(self, wanted: Option<&str>) -> Option<CatalogPack> {
        let has = |id: &str| self.categories.iter().any(|category| category == id);
        let loaders = LOADERS.iter().map(|(id, _)| *id).filter(|id| has(id)).collect();
        is_slug(&self.slug).then(|| CatalogPack {
            url: format!("{PACK_URL}{}", self.slug),
            slug: self.slug,
            title: self.title,
            author: self.author,
            description: self.description,
            icon: self.icon_url.filter(|url| is_image(url)),
            downloads: self.downloads,
            updated_at: self.date_modified,
            loaders,
            minecraft_version: wanted.map(String::from).or_else(|| newest(self.versions))
        })
    }
}

impl Search {
    fn is_right(&self) -> bool {
        self.text.chars().count() <= LONGEST_TEXT
            && self.page < LAST_PAGE
            && self.minecraft_version.as_deref().is_none_or(is_version)
            && self.loader.as_deref().is_none_or(|loader| LOADERS.iter().any(|(id, _)| *id == loader))
    }

    fn index(&self) -> &'static str {
        match self.sort {
            Sort::Popular if self.text.trim().is_empty() => "downloads",
            Sort::Popular => "relevance",
            Sort::Updated => "updated",
            Sort::Newest => "newest"
        }
    }

    fn facets(&self) -> String {
        let version = self.minecraft_version.as_ref().map(|version| format!("versions:{version}"));
        let loader = self.loader.as_ref().map(|loader| format!("categories:{loader}"));
        let facets: Vec<[String; 1]> = [Some("project_type:modpack".into()), version, loader].into_iter().flatten().map(|facet| [facet]).collect();
        json!(facets).to_string()
    }

    fn url(&self) -> Url {
        let query = [
            ("query", self.text.trim().to_string()),
            ("facets", self.facets()),
            ("index", self.index().into()),
            ("offset", (self.page * PAGE_SIZE).to_string()),
            ("limit", PAGE_SIZE.to_string())
        ];
        Url::parse_with_params(SEARCH_URL, query).expect("the search address is right")
    }
}

async fn ask(url: Url) -> reqwest::Result<SearchPage> {
    CLIENT.get(url).send().await?.error_for_status()?.json().await
}

pub async fn author_of(project_id: &str) -> Option<String> {
    let facets = json!([[format!("project_id:{project_id}")]]).to_string();
    let url = Url::parse_with_params(SEARCH_URL, [("facets", facets)]).ok()?;
    ask(url).await.ok()?.hits.into_iter().next().map(|hit| hit.author)
}

async fn load() -> reqwest::Result<Vec<Pack>> {
    let query = [("facets", r#"[["project_type:modpack"]]"#), ("index", "follows"), ("limit", POPULAR_COUNT)];
    let url = Url::parse_with_params(SEARCH_URL, query).expect("the search address is right");
    Ok(ask(url).await?.hits.into_iter().filter_map(Hit::into_pack).collect())
}

#[tauri::command]
pub async fn get_popular_packs(app: AppHandle) -> Result<PopularPacks, ApiError> {
    if let Ok(packs) = load().await {
        POPULAR_PACKS.save(&app, &packs);
        return Ok(PopularPacks { packs, is_fresh: true });
    }
    let packs = POPULAR_PACKS.read(&app).ok_or_else(|| ApiError::local("modrinth-unavailable"))?;
    Ok(PopularPacks { packs, is_fresh: false })
}

#[tauri::command]
pub async fn search_packs(search: Search) -> Result<CatalogPage, ApiError> {
    if !search.is_right() {
        return Err(ApiError::local("invalid-input"));
    }
    let found = ask(search.url()).await.map_err(|_| ApiError::local("modrinth-unavailable"))?;
    let wanted = search.minecraft_version.as_deref();
    Ok(CatalogPage {
        has_more: (search.page + 1) * PAGE_SIZE < found.total_hits,
        packs: found.hits.into_iter().filter_map(|hit| hit.into_catalog(wanted)).collect()
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    fn pack(hit: serde_json::Value) -> Option<Pack> {
        serde_json::from_value::<Hit>(hit).unwrap().into_pack()
    }

    #[test]
    fn takes_only_what_the_card_can_show() {
        let shown = pack(json!({
            "slug": "aged", "title": "Aged", "description": "x", "icon_url": "https://cdn.modrinth.com/a.png", "featured_gallery": null,
            "gallery": ["https://example.com/a.webp", "https://cdn.modrinth.com/b.webp"],
            "categories": ["adventure", "quilt", "neoforge"], "versions": ["1.20.1", "1.21.1", "25w02a"]
        })).unwrap();
        assert_eq!(shown.image.as_deref(), Some("https://cdn.modrinth.com/b.webp"));
        assert_eq!((shown.loader.as_deref(), shown.minecraft_version.as_deref()), (Some("NeoForge"), Some("1.21.1")));
        let bare = pack(json!({ "slug": "a", "title": "A", "description": "", "icon_url": "https://cdn.modrinth.com/a.png" })).unwrap();
        assert!(bare.is_icon && bare.image.is_some() && bare.loader.is_none());
        assert_eq!(pack(json!({ "slug": "../mods", "title": "A", "description": "" })), None);
    }

    fn search(value: serde_json::Value) -> Search {
        serde_json::from_value(value).unwrap()
    }

    #[test]
    fn finds_the_newest_release_by_number() {
        let versions = |names: &[&str]| names.iter().map(|name| name.to_string()).collect();
        assert_eq!(newest(versions(&["1.21.11", "1.21.2", "1.21.9", "25w02a"])).as_deref(), Some("1.21.11"));
        assert_eq!(newest(versions(&["1.21.9", "26.1", "1.8"])).as_deref(), Some("26.1"));
        assert_eq!(newest(versions(&["25w02a"])), None);
    }

    #[test]
    fn asks_modrinth_for_what_was_chosen() {
        let chosen = search(json!({ "text": " sky ", "minecraftVersion": "1.21.1", "loader": "fabric", "sort": "popular", "page": 2 }));
        assert!(chosen.is_right());
        assert_eq!(chosen.facets(), r#"[["project_type:modpack"],["versions:1.21.1"],["categories:fabric"]]"#);
        assert!(chosen.url().query().unwrap().contains("query=sky&"));
        assert!(chosen.url().query().unwrap().ends_with("index=relevance&offset=40&limit=20"));
        assert_eq!(search(json!({ "text": "", "minecraftVersion": null, "loader": null, "sort": "popular", "page": 0 })).index(), "downloads");
        assert!(!search(json!({ "text": "", "minecraftVersion": "1\"]", "loader": null, "sort": "newest", "page": 0 })).is_right());
        assert!(!search(json!({ "text": "", "minecraftVersion": null, "loader": "vanilla", "sort": "updated", "page": 0 })).is_right());
    }
}