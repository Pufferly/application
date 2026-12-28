use crate::application::storage::saved::Saved;
use serde::{Deserialize, Serialize};

pub const PROFILE: Saved<Profile> = Saved::file("account.json");

#[derive(Clone, Debug, PartialEq, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Profile {
    pub id: String,
    pub nickname: Option<String>,
    pub minecraft_name: Option<String>,
    pub minecraft_uuid: Option<String>,
    pub role: Option<String>
}