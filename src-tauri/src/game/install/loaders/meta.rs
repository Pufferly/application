use super::maven::MavenLibrary;
use crate::game::failure::Failure;
use crate::minecraft::versions;
use futures_util::future::try_join_all;
use serde::Deserialize;
use serde_json::{Value, json};
use std::path::Path;

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Profile {
    main_class: String,
    arguments: Value,
    libraries: Vec<MavenLibrary>
}

pub async fn load(url: &str, minecraft: &str, version: &str, libraries: &Path) -> Result<Value, Failure> {
    let profile: Profile = versions::load(&format!("{url}/loader/{minecraft}/{version}/profile/json")).await?;
    let described = try_join_all(profile.libraries.iter().map(|library| library.describe(libraries))).await?;
    Ok(json!({ "mainClass": profile.main_class, "arguments": profile.arguments, "libraries": described }))
}