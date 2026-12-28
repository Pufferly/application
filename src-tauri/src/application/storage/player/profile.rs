use crate::application::storage::saved::Saved;
use crate::microsoft::skin::Model;
use md5::{Digest, Md5};
use serde::{Deserialize, Serialize};
use uuid::{Builder, Uuid};

pub const PROFILE: Saved<Profile> = Saved::file("account.json");

#[derive(Clone, Debug, PartialEq, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Profile {
    pub id: String,
    pub nickname: Option<String>,
    pub minecraft_name: Option<String>,
    pub minecraft_uuid: Option<String>,
    pub default_skin: Option<String>,
    pub skin_hash: Option<String>,
    pub skin_model: Option<Model>,
    pub role: Option<String>
}

pub fn offline_id(name: &str) -> Uuid {
    Builder::from_md5_bytes(Md5::digest(format!("OfflinePlayer:{name}")).into()).into_uuid()
}

impl Profile {
    pub fn game_id(&self) -> Uuid {
        let minecraft = self.minecraft_uuid.as_deref().and_then(|uuid| Uuid::parse_str(uuid).ok());
        minecraft.unwrap_or_else(|| offline_id(self.nickname.as_deref().unwrap_or(&self.id)))
    }

    pub fn is_in_own_skin(&self) -> bool {
        self.minecraft_uuid.is_none() && self.skin_hash.is_some()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn an_offline_player_keeps_the_same_id_as_on_offline_servers() {
        assert_eq!(offline_id("Notch").to_string(), "b50ad385-829d-3141-a216-7e7d7539ba7f");
    }
}