use crate::application::storage::saved::Saved;
use crate::backend::CLIENT;
use crate::backend::api::ApiError;
use reqwest::Url;
use serde::{Deserialize, Serialize};
use tauri::AppHandle;

const SEARCH_URL: &str = "https://api.modrinth.com/v2/search";
const PACK_URL: &str = "https://modrinth.com/modpack/";
const IMAGE_HOST: &str = "cdn.modrinth.com";
const POPULAR_COUNT: &str = "3";
const POPULAR_PACKS: Saved<Vec<Pack>> = Saved::file("popular-packs.json");
const LOADERS: [(&str, &str); 4] = [("fabric", "Fabric"), ("forge", "Forge"), ("neoforge", "NeoForge"), ("quilt", "Quilt")];

#[derive(Deserialize)]
struct SearchPage {
    hits: Vec<Hit>
}

#[derive(Deserialize)]
struct Hit {
    slug: String,
    title: String,
    description: String,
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

fn is_image(url: &str) -> bool {
    Url::parse(url).is_ok_and(|url| url.scheme() == "https" && url.host_str() == Some(IMAGE_HOST))
}

fn is_slug(slug: &str) -> bool {
    !slug.is_empty() && slug.bytes().all(|byte| byte.is_ascii_alphanumeric() || b"-_.!+()'".contains(&byte))
}

fn is_release(version: &str) -> bool {
    version.split(".").all(|part| !part.is_empty() && part.bytes().all(|byte| byte.is_ascii_digit()))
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
            minecraft_version: self.versions.into_iter().rfind(|version| is_release(version))
        })
    }
}

async fn load() -> reqwest::Result<Vec<Pack>> {
    let query = [("facets", r#"[["project_type:modpack"]]"#), ("index", "follows"), ("limit", POPULAR_COUNT)];
    let url = Url::parse_with_params(SEARCH_URL, query).expect("the search address is right");
    let page: SearchPage = CLIENT.get(url).send().await?.error_for_status()?.json().await?;
    Ok(page.hits.into_iter().filter_map(Hit::into_pack).collect())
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

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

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
}