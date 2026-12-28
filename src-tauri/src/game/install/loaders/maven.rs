use crate::game::failure::Failure;
use crate::game::folders::inside;
use crate::game::install::download;
use serde::Deserialize;
use serde_json::{Value, json};
use std::path::Path;

const MOJANG_LIBRARIES_URL: &str = "https://libraries.minecraft.net";

#[derive(Debug, Deserialize)]
pub struct MavenLibrary {
    pub name: String,
    url: Option<String>,
    sha1: Option<String>,
    #[serde(default)]
    checksums: Vec<String>,
    size: Option<u64>
}

pub fn path_of(name: &str) -> Option<String> {
    let (name, ending) = name.split_once("@").unwrap_or((name, "jar"));
    let parts: Vec<_> = name.split(":").collect();
    let (group, artifact, version, classifier) = match parts[..] {
        [group, artifact, version] => (group, artifact, version, String::new()),
        [group, artifact, version, classifier] => (group, artifact, version, format!("-{classifier}")),
        _ => return None
    };
    Some(format!("{}/{artifact}/{version}/{artifact}-{version}{classifier}.{ending}", group.replace(".", "/")))
}

pub fn described(name: &str, path: &str, url: &str, sha1: &str, size: u64) -> Value {
    json!({ "name": name, "downloads": { "artifact": { "path": path, "url": url, "sha1": sha1, "size": size } } })
}

impl MavenLibrary {
    pub async fn describe(&self, libraries: &Path) -> Result<Value, Failure> {
        let path = path_of(&self.name).ok_or(Failure::LoaderFailed)?;
        let url = format!("{}/{path}", self.url.as_deref().unwrap_or(MOJANG_LIBRARIES_URL).trim_end_matches("/"));
        if let Some((sha1, size)) = self.sha1.as_deref().zip(self.size) {
            return Ok(described(&self.name, &path, &url, sha1, size));
        }
        let file = inside(libraries, &path).ok_or(Failure::LoaderFailed)?;
        let sha1 = match self.checksums.first() {
            Some(sha1) => sha1.clone(),
            None => download::sha1_of(&url).await?
        };
        let content = download::small(&url, &sha1, &file).await?;
        Ok(described(&self.name, &path, &url, &sha1, content.len() as u64))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn finds_where_a_library_lies() {
        assert_eq!(path_of("net.fabricmc:fabric-loader:0.20.1").as_deref(), Some("net/fabricmc/fabric-loader/0.20.1/fabric-loader-0.20.1.jar"));
        assert_eq!(path_of("a.b:c:1:mappings@txt").as_deref(), Some("a/b/c/1/c-1-mappings.txt"));
        assert_eq!(path_of("a:b"), None);
    }
}