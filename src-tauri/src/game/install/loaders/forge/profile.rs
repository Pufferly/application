use crate::game::install::loaders::maven::MavenLibrary;
use crate::game::install::version::Library;
use serde::Deserialize;
use serde_json::Value;
use std::collections::HashMap;

const CLIENT: &str = "client";

#[derive(Deserialize)]
#[serde(untagged)]
pub enum Profile {
    Old(OldProfile),
    New(NewProfile)
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct OldProfile {
    pub install: OldInstall,
    pub version_info: OldVersion
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct OldInstall {
    pub path: String,
    pub file_path: String
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct OldVersion {
    pub main_class: String,
    pub minecraft_arguments: String,
    pub libraries: Vec<OldLibrary>
}

#[derive(Deserialize)]
pub struct OldLibrary {
    #[serde(flatten)]
    pub source: MavenLibrary,
    clientreq: Option<bool>,
    natives: Option<Value>
}

#[derive(Default, Deserialize)]
pub struct NewProfile {
    pub json: String,
    #[serde(default)]
    pub data: HashMap<String, Sided>,
    #[serde(default)]
    pub processors: Vec<Processor>,
    #[serde(default)]
    pub libraries: Vec<Library>
}

#[derive(Deserialize)]
pub struct Sided {
    pub client: String
}

#[derive(Deserialize)]
pub struct Processor {
    sides: Option<Vec<String>>,
    pub jar: String,
    #[serde(default)]
    pub classpath: Vec<String>,
    #[serde(default)]
    pub args: Vec<String>,
    #[serde(default)]
    pub outputs: HashMap<String, String>
}

impl OldLibrary {
    pub fn is_for_client(&self) -> bool {
        self.clientreq != Some(false) && self.natives.is_none()
    }
}

impl Processor {
    pub fn is_for_client(&self) -> bool {
        self.sides.as_ref().is_none_or(|sides| sides.iter().any(|side| side == CLIENT))
    }
}