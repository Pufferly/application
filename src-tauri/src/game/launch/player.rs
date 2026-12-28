use crate::application::storage::player::profile::Profile;
use crate::microsoft::session::Session;
use md5::{Digest, Md5};
use uuid::{Builder, Uuid};

#[derive(Clone, Debug, PartialEq)]
pub struct Player {
    pub name: String,
    pub id: String,
    pub token: Option<String>
}

fn offline_id(name: &str) -> Uuid {
    Builder::from_md5_bytes(Md5::digest(format!("OfflinePlayer:{name}")).into()).into_uuid()
}

impl Player {
    pub fn of(profile: Profile) -> Option<Self> {
        if let Some((name, id)) = profile.minecraft_name.zip(profile.minecraft_uuid) {
            return Some(Self { name, id: id.replace("-", ""), token: None });
        }
        let name = profile.nickname?;
        let id = offline_id(&name).simple().to_string();
        Some(Self { name, id, token: None })
    }

    pub fn online(session: Session) -> Self {
        Self { name: session.name, id: session.id, token: Some(session.token) }
    }

    pub fn access_token(&self) -> String {
        self.token.clone().unwrap_or_else(|| "0".into())
    }

    pub fn old_session(&self) -> String {
        self.token.as_ref().map_or_else(|| "0".into(), |token| format!("token:{token}:{}", self.id))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn profile(nickname: Option<&str>, minecraft: Option<(&str, &str)>) -> Profile {
        let (minecraft_name, minecraft_uuid) = minecraft.map(|(name, id)| (name.into(), id.into())).unzip();
        Profile { id: "1".into(), nickname: nickname.map(Into::into), minecraft_name, minecraft_uuid, role: None }
    }

    #[test]
    fn an_offline_player_keeps_the_same_id_as_on_offline_servers() {
        assert_eq!(offline_id("Notch").to_string(), "b50ad385-829d-3141-a216-7e7d7539ba7f");
    }

    #[test]
    fn a_microsoft_player_plays_under_the_minecraft_name() {
        let player = Player::of(profile(Some("builder"), Some(("Notch", "069a79f4-44e9-4726-a5be-fca90e38aaf5")))).unwrap();
        assert_eq!((player.name.as_str(), player.id.as_str()), ("Notch", "069a79f444e94726a5befca90e38aaf5"));
        assert_eq!(Player::of(profile(Some("builder"), None)).unwrap().name, "builder");
        assert_eq!(Player::of(profile(None, None)), None);
    }
}