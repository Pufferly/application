mod curseforge;
pub mod install;
mod modrinth;
mod mrpack;
pub mod popular;
pub mod project;
pub mod search;

use reqwest::Url;
use serde::{Deserialize, Serialize};

const LOADERS: [(&str, &str); 4] = [("fabric", "Fabric"), ("forge", "Forge"), ("neoforge", "NeoForge"), ("quilt", "Quilt")];

#[derive(Clone, Copy, Debug, Default, PartialEq, Deserialize, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum Source {
    #[default]
    Modrinth,
    Curseforge
}

fn is_image_on(host: &str, url: &str) -> bool {
    Url::parse(url).is_ok_and(|url| url.scheme() == "https" && url.host_str() == Some(host))
}

fn is_slug(slug: &str) -> bool {
    !slug.is_empty() && slug.bytes().all(|byte| byte.is_ascii_alphanumeric() || b"-_.!+()'".contains(&byte))
}

fn release_of(version: &str) -> Option<Vec<u32>> {
    version.split(".").map(|part| part.parse().ok()).collect()
}

fn newest(versions: Vec<String>) -> Option<String> {
    versions.into_iter().filter_map(|version| Some((release_of(&version)?, version))).max().map(|(_, version)| version)
}

fn loaders_of(names: &[String]) -> impl Iterator<Item = (&'static str, &'static str)> {
    LOADERS.into_iter().filter(|(id, _)| names.iter().any(|name| name == id))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn finds_the_newest_release_by_number() {
        let versions = |names: &[&str]| names.iter().map(|name| name.to_string()).collect();
        assert_eq!(newest(versions(&["1.21.11", "1.21.2", "1.21.9", "25w02a"])).as_deref(), Some("1.21.11"));
        assert_eq!(newest(versions(&["1.21.9", "26.1", "1.8"])).as_deref(), Some("26.1"));
        assert_eq!(newest(versions(&["25w02a"])), None);
    }
}