use super::versions::{self, LIST_LIMIT, is_version, load, unavailable};
use crate::backend::CLIENT;
use crate::backend::api::ApiError;
use reqwest::StatusCode;
use serde::{Deserialize, Serialize};
use std::cmp::Reverse;
use std::collections::HashMap;

pub const FABRIC_URL: &str = "https://meta.fabricmc.net/v2/versions";
pub const QUILT_URL: &str = "https://meta.quiltmc.org/v3/versions";
const FORGE_VERSIONS_URL: &str = "https://maven.minecraftforge.net/net/minecraftforge/forge/maven-metadata.xml";
const FORGE_PROMOTIONS_URL: &str = "https://files.minecraftforge.net/net/minecraftforge/forge/promotions_slim.json";
const NEOFORGE_URL: &str = "https://maven.neoforged.net/api/maven/versions/releases/net/neoforged/neoforge";
const FIRST_NEOFORGE_URL: &str = "https://maven.neoforged.net/api/maven/versions/releases/net/neoforged/forge";
const FIRST_FORGE_INSTALLER: [u64; 3] = [1, 7, 10];
const FIRST_YEAR: u64 = 25;

#[derive(Clone, Copy, Debug, PartialEq, Deserialize, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum Loader {
    Vanilla,
    Fabric,
    Forge,
    NeoForge,
    Quilt
}

impl Loader {
    pub fn name(self) -> &'static str {
        match self {
            Self::Vanilla => "vanilla",
            Self::Fabric => "fabric",
            Self::Forge => "forge",
            Self::NeoForge => "neoforge",
            Self::Quilt => "quilt"
        }
    }

    pub fn title(self) -> &'static str {
        match self {
            Self::Vanilla => "Vanilla",
            Self::Fabric => "Fabric",
            Self::Forge => "Forge",
            Self::NeoForge => "NeoForge",
            Self::Quilt => "Quilt"
        }
    }
}

#[derive(Debug, Default, PartialEq, Serialize)]
pub struct LoaderVersions {
    versions: Vec<String>,
    recommended: Option<String>,
    nearest: Option<String>
}

#[derive(Debug, PartialEq)]
struct Build {
    minecraft: String,
    version: String
}

#[derive(Deserialize)]
struct MetaEntry {
    loader: MetaLoader
}

#[derive(Deserialize)]
struct MetaLoader {
    version: String,
    stable: Option<bool>
}

#[derive(Deserialize)]
struct MetaGame {
    version: String
}

#[derive(Deserialize)]
struct MavenVersions {
    versions: Vec<String>
}

#[derive(Deserialize)]
struct Promotions {
    promos: HashMap<String, String>
}

fn numbers(version: &str) -> Vec<u64> {
    version.split(|char: char| ".-+".contains(char)).filter_map(|part| part.parse().ok()).collect()
}

fn age(version: &str) -> (Vec<u64>, bool, Vec<u64>) {
    match version.split_once(|char: char| "-+".contains(char)) {
        Some((release, draft)) => (numbers(release), false, numbers(draft)),
        None => (numbers(version), true, Vec::new())
    }
}

fn newest_first(mut versions: Vec<String>) -> Vec<String> {
    versions.retain(|version| is_version(version));
    versions.sort_by_cached_key(|version| Reverse(age(version)));
    versions.dedup();
    versions
}

fn nearest<'a>(releases: &'a [String], minecraft: &str, is_supported: impl Fn(&str) -> bool) -> Option<&'a String> {
    let chosen = releases.iter().position(|release| release == minecraft)?;
    let supported = releases.iter().enumerate().filter(|(_, release)| is_supported(release));
    supported.min_by_key(|(index, _)| (index.abs_diff(chosen), Reverse(*index))).map(|(_, release)| release)
}

async fn with_nearest(list: LoaderVersions, minecraft: &str, supported: &[String]) -> reqwest::Result<LoaderVersions> {
    if !list.versions.is_empty() {
        return Ok(list);
    }
    let releases = versions::manifest().await?.releases();
    let nearest = nearest(&releases, minecraft, |release| supported.iter().any(|version| version == release)).cloned();
    Ok(LoaderVersions { nearest, ..list })
}

fn meta_versions(entries: Vec<MetaEntry>) -> LoaderVersions {
    let loaders = entries.into_iter().map(|entry| entry.loader);
    let (stable, other): (Vec<_>, Vec<_>) = loaders.partition(|loader| loader.stable.unwrap_or(!loader.version.contains("-")));
    let names = |loaders: Vec<MetaLoader>| newest_first(loaders.into_iter().map(|loader| loader.version).collect());
    let stable = names(stable);
    let recommended = stable.first().cloned();
    let versions = newest_first(stable.into_iter().chain(names(other)).collect());
    LoaderVersions { versions, recommended, nearest: None }
}

async fn from_meta(url: &str, minecraft: &str) -> reqwest::Result<LoaderVersions> {
    let answer = CLIENT.get(format!("{url}/loader/{minecraft}")).timeout(LIST_LIMIT).send().await?;
    let is_unknown = matches!(answer.status(), StatusCode::NOT_FOUND | StatusCode::BAD_REQUEST);
    let entries = if is_unknown { Vec::new() } else { answer.error_for_status()?.json().await? };
    let list = meta_versions(entries);
    if !list.versions.is_empty() {
        return Ok(list);
    }
    let games: Vec<MetaGame> = load(&format!("{url}/game")).await?;
    with_nearest(list, minecraft, &games.into_iter().map(|game| game.version).collect::<Vec<_>>()).await
}

fn versions_for(builds: &[Build], minecraft: &str) -> Vec<String> {
    newest_first(builds.iter().filter(|build| build.minecraft == minecraft).map(|build| build.version.clone()).collect())
}

fn prefixed_build(name: &str) -> Option<Build> {
    let (minecraft, version) = name.split_once("-")?;
    Some(Build { minecraft: minecraft.into(), version: version.into() })
}

fn forge_builds(metadata: &str) -> Vec<Build> {
    let names = metadata.split("<version>").skip(1).filter_map(|rest| rest.split("</version>").next());
    names.filter_map(prefixed_build).filter(|build| numbers(&build.minecraft) >= FIRST_FORGE_INSTALLER.to_vec()).collect()
}

fn forge_recommended(versions: &[String], promos: &HashMap<String, String>, minecraft: &str) -> Option<String> {
    let promo = ["recommended", "latest"].iter().find_map(|kind| promos.get(&format!("{minecraft}-{kind}")))?;
    let is_promoted = |version: &&String| version.split("-").next() == Some(promo);
    versions.iter().find(is_promoted).cloned()
}

fn neoforge_build(version: &str) -> Option<Build> {
    let release = version.split("-").next()?.split(".").map(str::parse).collect::<Result<Vec<u64>, _>>().ok()?;
    let minecraft = match release[..] {
        [year, drop, 0, _] if year >= FIRST_YEAR => format!("{year}.{drop}"),
        [year, drop, patch, _] if year >= FIRST_YEAR => format!("{year}.{drop}.{patch}"),
        [minor, 0, _] => format!("1.{minor}"),
        [minor, patch, _] => format!("1.{minor}.{patch}"),
        _ => return None
    };
    Some(Build { minecraft, version: version.into() })
}

async fn from_forge(minecraft: &str) -> reqwest::Result<LoaderVersions> {
    let metadata = async { CLIENT.get(FORGE_VERSIONS_URL).timeout(LIST_LIMIT).send().await?.error_for_status()?.text().await };
    let (metadata, promotions) = tokio::try_join!(metadata, load::<Promotions>(FORGE_PROMOTIONS_URL))?;
    let builds = forge_builds(&metadata);
    let versions = versions_for(&builds, minecraft);
    let recommended = forge_recommended(&versions, &promotions.promos, minecraft);
    let supported = builds.into_iter().map(|build| build.minecraft).collect::<Vec<_>>();
    with_nearest(LoaderVersions { versions, recommended, nearest: None }, minecraft, &supported).await
}

async fn from_neoforge(minecraft: &str) -> reqwest::Result<LoaderVersions> {
    let (current, first) = tokio::try_join!(load::<MavenVersions>(NEOFORGE_URL), load::<MavenVersions>(FIRST_NEOFORGE_URL))?;
    let current = current.versions.iter().filter_map(|version| neoforge_build(version));
    let builds = current.chain(first.versions.iter().filter_map(|name| prefixed_build(name))).collect::<Vec<_>>();
    let versions = versions_for(&builds, minecraft);
    let recommended = versions.iter().find(|version| !version.contains("-")).cloned();
    let supported = builds.into_iter().map(|build| build.minecraft).collect::<Vec<_>>();
    with_nearest(LoaderVersions { versions, recommended, nearest: None }, minecraft, &supported).await
}

fn full_name(versions: &[String], version: &str) -> Option<String> {
    let is_same = |known: &&String| known.as_str() == version || known.split("-").next() == Some(version);
    versions.iter().find(is_same).cloned()
}

pub async fn exact_version(loader: Loader, minecraft: &str, version: Option<String>) -> Option<String> {
    let version = version?;
    if loader != Loader::Forge {
        return Some(version);
    }
    let known = from_forge(minecraft).await.ok().and_then(|list| full_name(&list.versions, &version));
    Some(known.unwrap_or(version))
}

#[tauri::command]
pub async fn get_loader_versions(loader: Loader, minecraft_version: String) -> Result<LoaderVersions, ApiError> {
    if !is_version(&minecraft_version) {
        return Ok(LoaderVersions::default());
    }
    let list = match loader {
        Loader::Vanilla => Ok(LoaderVersions::default()),
        Loader::Fabric => from_meta(FABRIC_URL, &minecraft_version).await,
        Loader::Forge => from_forge(&minecraft_version).await,
        Loader::NeoForge => from_neoforge(&minecraft_version).await,
        Loader::Quilt => from_meta(QUILT_URL, &minecraft_version).await
    };
    list.map_err(unavailable)
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    fn strings(names: &[&str]) -> Vec<String> {
        names.iter().map(ToString::to_string).collect()
    }

    #[test]
    fn puts_new_versions_first_and_recommends_a_stable_one() {
        let entries = ["0.20.0-beta.9", "0.24.0", "0.30.2", "0.31.0-beta.5", "0.30.10"].map(|version| json!({ "loader": { "version": version } }));
        let list = meta_versions(serde_json::from_value(json!(entries)).unwrap());
        assert_eq!(list.versions, ["0.31.0-beta.5", "0.30.10", "0.30.2", "0.24.0", "0.20.0-beta.9"]);
        assert_eq!(list.recommended.as_deref(), Some("0.30.10"));
    }

    #[test]
    fn reads_forge_builds_that_can_be_installed() {
        let builds = forge_builds("<versions><version>1.20.1-47.4.10</version><version>1.20.1-47.4.28</version><version>1.6.4-9.11.1.1345</version><version>1.7.10-10.13.4.1614-1.7.10</version></versions>");
        let versions = versions_for(&builds, "1.20.1");
        assert_eq!(versions, ["47.4.28", "47.4.10"]);
        assert!(versions_for(&builds, "1.6.4").is_empty());
        let promos = HashMap::from([("1.20.1-latest", "47.4.28"), ("1.20.1-recommended", "47.4.10"), ("1.7.10-latest", "10.13.4.1614")].map(|(key, value)| (key.to_string(), value.to_string())));
        assert_eq!(forge_recommended(&versions, &promos, "1.20.1").as_deref(), Some("47.4.10"));
        assert_eq!(forge_recommended(&versions_for(&builds, "1.7.10"), &promos, "1.7.10").as_deref(), Some("10.13.4.1614-1.7.10"));
    }

    #[test]
    fn finds_an_old_forge_build_by_its_short_name() {
        let versions = strings(&["47.4.28", "10.13.4.1614-1.7.10"]);
        assert_eq!(full_name(&versions, "10.13.4.1614").as_deref(), Some("10.13.4.1614-1.7.10"));
        assert_eq!((full_name(&versions, "47.4.28").as_deref(), full_name(&versions, "47.4")), (Some("47.4.28"), None));
    }

    #[test]
    fn knows_which_minecraft_a_neoforge_build_is_for() {
        let minecraft = |version: &str| neoforge_build(version).map(|build| build.minecraft);
        assert_eq!(minecraft("21.1.265").as_deref(), Some("1.21.1"));
        assert_eq!(minecraft("21.0.10-beta").as_deref(), Some("1.21"));
        assert_eq!(minecraft("26.3.0.5").as_deref(), Some("26.3"));
        assert_eq!(minecraft("26.4.1.7-beta").as_deref(), Some("26.4.1"));
        assert_eq!(minecraft("0.25w14craftmine.3-beta"), None);
    }

    #[test]
    fn suggests_the_nearest_supported_version() {
        let releases = strings(&["26.4", "26.3", "26.2", "1.21", "1.20"]);
        let found = |minecraft: &str, supported: &[&str]| nearest(&releases, minecraft, |release| supported.contains(&release)).cloned();
        assert_eq!(found("26.4", &["26.2", "1.20"]).as_deref(), Some("26.2"));
        assert_eq!(found("26.2", &["26.3", "1.21"]).as_deref(), Some("1.21"));
        assert_eq!(found("26.2", &[]), None);
    }
}