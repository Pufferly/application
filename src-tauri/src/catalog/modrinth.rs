use super::popular::Pack;
use super::search::{CatalogPack, CatalogPage, PAGE_SIZE, Search, Sort};
use super::{Source, is_image_on, is_slug, loaders_of, newest};
use crate::backend::CLIENT;
use crate::backend::api::ApiError;
use reqwest::Url;
use serde::Deserialize;
use serde_json::json;

const SEARCH_URL: &str = "https://api.modrinth.com/v2/search";
pub const PACK_URL: &str = "https://modrinth.com/modpack/";
const IMAGE_HOST: &str = "cdn.modrinth.com";
const POPULAR_COUNT: &str = "12";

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

pub fn is_image(url: &str) -> bool {
    is_image_on(IMAGE_HOST, url)
}

impl Hit {
    fn into_pack(self) -> Option<Pack> {
        let picture = self.featured_gallery.into_iter().chain(self.gallery).find(|url| is_image(url));
        let is_icon = picture.is_none();
        let loader = loaders_of(&self.categories).next();
        is_slug(&self.slug).then(|| Pack {
            source: Source::Modrinth,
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
        let loaders = loaders_of(&self.categories).map(|(id, _)| id).collect();
        is_slug(&self.slug).then(|| CatalogPack {
            source: Source::Modrinth,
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

pub async fn popular() -> reqwest::Result<Vec<Pack>> {
    let query = [("facets", r#"[["project_type:modpack"]]"#), ("index", "follows"), ("limit", POPULAR_COUNT)];
    let url = Url::parse_with_params(SEARCH_URL, query).expect("the search address is right");
    Ok(ask(url).await?.hits.into_iter().filter_map(Hit::into_pack).collect())
}

pub async fn search(search: &Search) -> Result<CatalogPage, ApiError> {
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
    fn asks_modrinth_for_what_was_chosen() {
        let chosen = search(json!({ "source": "modrinth", "text": " sky ", "minecraftVersion": "1.21.1", "loader": "fabric", "sort": "popular", "page": 2 }));
        assert_eq!(chosen.facets(), r#"[["project_type:modpack"],["versions:1.21.1"],["categories:fabric"]]"#);
        assert!(chosen.url().query().unwrap().contains("query=sky&"));
        assert!(chosen.url().query().unwrap().ends_with("index=relevance&offset=40&limit=20"));
        assert_eq!(search(json!({ "source": "modrinth", "text": "", "minecraftVersion": null, "loader": null, "sort": "popular", "page": 0 })).index(), "downloads");
    }
}