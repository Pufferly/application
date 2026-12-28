use super::modrinth::{LOADERS, PACK_URL, author_of, is_image, is_slug, newest};
use crate::backend::api::ApiError;
use crate::game::install::download::Download;
use crate::minecraft::loaders::Loader;
use crate::minecraft::versions::{is_version, load};
use serde::{Deserialize, Serialize};

const API_URL: &str = "https://api.modrinth.com/v2";
const PACK_ENDING: &str = ".mrpack";
const OWN_LICENSE: &str = "LicenseRef-";

#[derive(Deserialize)]
struct Project {
    id: String,
    slug: String,
    title: String,
    #[serde(default)]
    body: String,
    icon_url: Option<String>,
    #[serde(default)]
    gallery: Vec<Picture>,
    #[serde(default)]
    downloads: u64,
    #[serde(default)]
    updated: String,
    license: Option<License>,
    #[serde(default)]
    loaders: Vec<String>,
    #[serde(default)]
    game_versions: Vec<String>
}

#[derive(Deserialize)]
struct Picture {
    url: String,
    raw_url: Option<String>,
    title: Option<String>,
    #[serde(default)]
    featured: bool
}

#[derive(Deserialize)]
struct License {
    id: String,
    name: Option<String>
}

#[derive(Deserialize)]
pub struct Version {
    id: String,
    pub project_id: String,
    pub version_number: String,
    version_type: String,
    #[serde(default)]
    loaders: Vec<String>,
    #[serde(default)]
    game_versions: Vec<String>,
    date_published: String,
    #[serde(default)]
    downloads: u64,
    files: Vec<VersionFile>
}

#[derive(Clone, Deserialize)]
struct VersionFile {
    url: String,
    filename: String,
    size: u64,
    hashes: Hashes
}

#[derive(Clone, Deserialize)]
pub struct Hashes {
    pub sha512: String
}

#[derive(Debug, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PackPicture {
    url: String,
    full_url: String,
    title: Option<String>
}

#[derive(Debug, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PackDetails {
    slug: String,
    url: String,
    title: String,
    author: Option<String>,
    body: String,
    icon: Option<String>,
    cover: Option<String>,
    gallery: Vec<PackPicture>,
    downloads: u64,
    updated_at: String,
    license: Option<String>,
    loaders: Vec<&'static str>,
    minecraft_version: Option<String>
}

#[derive(Debug, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PackVersion {
    id: String,
    number: String,
    kind: String,
    loader: Loader,
    minecraft_version: String,
    published_at: String,
    downloads: u64
}

impl License {
    fn title(self) -> String {
        let name = self.name.filter(|name| !name.trim().is_empty());
        name.unwrap_or_else(|| self.id.strip_prefix(OWN_LICENSE).map_or(self.id.clone(), |own| own.replace("-", " ")))
    }
}

impl Picture {
    fn into_shown(self) -> Option<PackPicture> {
        let full_url = self.raw_url.filter(|url| is_image(url)).unwrap_or_else(|| self.url.clone());
        let title = self.title.filter(|title| !title.trim().is_empty());
        is_image(&self.url).then_some(PackPicture { url: self.url, full_url, title })
    }
}

impl Project {
    fn into_details(self, author: Option<String>) -> Option<PackDetails> {
        let featured = self.gallery.iter().position(|picture| picture.featured && is_image(&picture.url)).unwrap_or(0);
        let mut pictures = self.gallery;
        if !pictures.is_empty() {
            pictures[..=featured].rotate_right(1);
        }
        let gallery: Vec<_> = pictures.into_iter().filter_map(Picture::into_shown).collect();
        is_slug(&self.slug).then(|| PackDetails {
            url: format!("{PACK_URL}{}", self.slug),
            slug: self.slug,
            title: self.title,
            author: author.filter(|name| !name.is_empty()),
            body: self.body,
            icon: self.icon_url.filter(|url| is_image(url)),
            cover: gallery.first().map(|picture| picture.full_url.clone()),
            gallery,
            downloads: self.downloads,
            updated_at: self.updated,
            license: self.license.map(License::title),
            loaders: LOADERS.iter().map(|(id, _)| *id).filter(|id| self.loaders.iter().any(|loader| loader == id)).collect(),
            minecraft_version: newest(self.game_versions)
        })
    }
}

impl Version {
    pub fn loader(&self) -> Loader {
        let has = |name: &str| self.loaders.iter().any(|loader| loader == name);
        let known = [Loader::Fabric, Loader::Forge, Loader::NeoForge, Loader::Quilt];
        known.into_iter().find(|loader| has(loader.name())).unwrap_or(Loader::Vanilla)
    }

    pub fn minecraft_version(&self) -> Option<String> {
        newest(self.game_versions.clone()).or_else(|| self.game_versions.last().cloned())
    }

    pub fn archive(&self) -> Option<Download> {
        let file = self.files.iter().find(|file| file.filename.ends_with(PACK_ENDING))?;
        Some(Download { url: file.url.clone(), checksum: file.hashes.sha512.to_lowercase(), size: file.size })
    }

    fn into_shown(self) -> Option<PackVersion> {
        self.archive()?;
        Some(PackVersion {
            loader: self.loader(),
            minecraft_version: self.minecraft_version()?,
            id: self.id,
            number: self.version_number,
            kind: self.version_type,
            published_at: self.date_published,
            downloads: self.downloads
        })
    }
}

fn unavailable(error: reqwest::Error) -> ApiError {
    ApiError::local(if error.status().is_some_and(|status| status.as_u16() == 404) { "not-found" } else { "modrinth-unavailable" })
}

pub async fn version_of(id: &str) -> Result<Version, ApiError> {
    if !is_version(id) {
        return Err(ApiError::local("invalid-input"));
    }
    load(&format!("{API_URL}/version/{id}")).await.map_err(unavailable)
}

#[tauri::command]
pub async fn get_pack(slug: String) -> Result<PackDetails, ApiError> {
    if !is_slug(&slug) {
        return Err(ApiError::local("not-found"));
    }
    let project: Project = load(&format!("{API_URL}/project/{slug}")).await.map_err(unavailable)?;
    let author = author_of(&project.id).await;
    project.into_details(author).ok_or_else(|| ApiError::local("not-found"))
}

#[tauri::command]
pub async fn get_pack_versions(slug: String) -> Result<Vec<PackVersion>, ApiError> {
    if !is_slug(&slug) {
        return Err(ApiError::local("not-found"));
    }
    let versions: Vec<Version> = load(&format!("{API_URL}/project/{slug}/version?include_changelog=false")).await.map_err(unavailable)?;
    Ok(versions.into_iter().filter_map(Version::into_shown).collect())
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn shows_the_featured_picture_first_and_only_safe_ones() {
        let project: Project = serde_json::from_value(json!({
            "id": "a", "slug": "aged", "title": "Aged", "body": "x", "icon_url": "https://example.com/a.png", "loaders": ["quilt", "fabric"],
            "game_versions": ["1.20.1", "1.21.11", "1.21.2"], "license": { "id": "LicenseRef-All-Rights-Reserved", "name": "" },
            "gallery": [
                { "url": "https://cdn.modrinth.com/1.webp" }, { "url": "https://example.com/2.webp" },
                { "url": "https://cdn.modrinth.com/3.webp", "raw_url": "https://cdn.modrinth.com/3.png", "featured": true }
            ]
        })).unwrap();
        let details = project.into_details(Some(String::new())).unwrap();
        let urls: Vec<_> = details.gallery.iter().map(|picture| picture.url.as_str()).collect();
        assert_eq!(urls, ["https://cdn.modrinth.com/3.webp", "https://cdn.modrinth.com/1.webp"]);
        assert_eq!(details.cover.as_deref(), Some("https://cdn.modrinth.com/3.png"));
        assert_eq!((details.icon, details.author, details.loaders), (None, None, vec!["fabric", "quilt"]));
        assert_eq!((details.license.as_deref(), details.minecraft_version.as_deref()), (Some("All Rights Reserved"), Some("1.21.11")));
    }

    #[test]
    fn offers_only_versions_with_a_pack_file() {
        let version = |filename: &str| serde_json::from_value::<Version>(json!({
            "id": "b", "project_id": "a", "version_number": "1.0", "version_type": "release", "loaders": ["neoforge"], "game_versions": ["1.21.1"], "date_published": "2026-01-01T00:00:00Z",
            "files": [{ "url": "https://cdn.modrinth.com/a.zip", "filename": filename, "size": 5, "hashes": { "sha512": "AB" } }]
        })).unwrap();
        assert_eq!(version("a.mrpack").archive().unwrap().checksum, "ab");
        assert_eq!(version("a.mrpack").into_shown().unwrap().loader, Loader::NeoForge);
        assert_eq!(version("a.zip").into_shown(), None);
    }
}