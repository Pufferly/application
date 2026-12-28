use crate::application::storage::launcher::language::Language;
use crate::application::storage::player::profile::Profile;
use crate::game::activities::Game;
use std::time::{SystemTime, UNIX_EPOCH};
use uuid::Uuid;

const SHORTEST_TEXT: usize = 2;
const HEADS_URL: &str = "https://mc-heads.net/avatar";
const HEAD_SIZE: u32 = 128;

pub enum Situation {
    Choosing,
    Downloading { name: String },
    Playing { game: Game, since: SystemTime }
}

#[derive(Debug, PartialEq)]
pub struct Head {
    pub image: String,
    pub nickname: String
}

impl Head {
    pub fn of(profile: &Profile, skin_id: Option<&str>) -> Option<Self> {
        let nickname = profile.minecraft_name.as_ref().or(profile.nickname.as_ref())?;
        let source = match skin_id {
            Some(_) if profile.is_in_own_skin() => return None,
            Some(id) => id.into(),
            None => Uuid::parse_str(profile.minecraft_uuid.as_deref()?).ok()?.simple().to_string()
        };
        Some(Self { image: format!("{HEADS_URL}/{source}/{HEAD_SIZE}"), nickname: nickname.clone() })
    }
}

#[derive(Debug, PartialEq)]
pub struct Presence {
    pub details: String,
    pub state: String,
    pub since: Option<i64>,
    pub head: Option<Head>,
    pub button: (&'static str, &'static str)
}

struct Texts {
    in_launcher: &'static str,
    choosing: &'static str,
    downloading: &'static str,
    button: (&'static str, &'static str)
}

fn texts(language: Language) -> Texts {
    match language {
        Language::En => Texts {
            in_launcher: "In the launcher",
            choosing: "Choosing what to play",
            downloading: "Downloading",
            button: ("Get Pufferly", "https://pufferly.net/download")
        },
        Language::Ru => Texts {
            in_launcher: "В лаунчере",
            choosing: "Выбирает, во что поиграть",
            downloading: "Скачивает",
            button: ("Скачать Pufferly", "https://pufferly.net/ru/download")
        },
        Language::Uk => Texts {
            in_launcher: "У лаунчері",
            choosing: "Обирає, у що пограти",
            downloading: "Завантажує",
            button: ("Завантажити Pufferly", "https://pufferly.net/uk/download")
        }
    }
}

fn title_of(name: String) -> String {
    if name.chars().count() < SHORTEST_TEXT { format!("«{name}»") } else { name }
}

fn seconds(time: SystemTime) -> i64 {
    time.duration_since(UNIX_EPOCH).map_or(0, |time| time.as_secs() as i64)
}

impl Presence {
    pub fn of(situation: Situation, head: Option<Head>, language: Language) -> Self {
        let Texts { in_launcher, choosing, downloading, button } = texts(language);
        let (details, state, since) = match situation {
            Situation::Choosing => (in_launcher.into(), choosing.into(), None),
            Situation::Downloading { name } => (in_launcher.into(), format!("{downloading} {name}"), None),
            Situation::Playing { game, since } => {
                (title_of(game.name), format!("{} {}", game.loader.title(), game.version), Some(seconds(since)))
            }
        };
        Self { details, state, since, head, button }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::minecraft::loaders::Loader;
    use std::time::Duration;

    fn playing(name: &str) -> Presence {
        let game = Game { name: name.into(), loader: Loader::NeoForge, version: "1.21.1".into() };
        Presence::of(Situation::Playing { game, since: UNIX_EPOCH + Duration::from_secs(100) }, None, Language::Ru)
    }

    #[test]
    fn a_game_shows_its_instance_loader_and_time() {
        let shown = playing("Ocean Tales");
        assert_eq!((shown.details.as_str(), shown.state.as_str()), ("Ocean Tales", "NeoForge 1.21.1"));
        assert_eq!(shown.since, Some(100));
    }

    #[test]
    fn a_new_skin_changes_the_head() {
        let profile = |uuid: Option<&str>| Profile {
            id: "1".into(),
            nickname: Some("Builder".into()),
            minecraft_name: uuid.map(|_| "Notch".into()),
            minecraft_uuid: uuid.map(Into::into),
            default_skin: None,
            skin_hash: None,
            skin_model: None,
            role: None
        };
        let notch = profile(Some("069a79f4-44e9-4726-a5be-fca90e38aaf5"));
        let head = |image: &str, nickname: &str| Some(Head { image: image.into(), nickname: nickname.into() });
        assert_eq!(Head::of(&notch, None), head("https://mc-heads.net/avatar/069a79f444e94726a5befca90e38aaf5/128", "Notch"));
        assert_eq!(Head::of(&notch, Some("ab12")), head("https://mc-heads.net/avatar/ab12/128", "Notch"));
        assert_eq!(Head::of(&profile(None), Some("c3")), head("https://mc-heads.net/avatar/c3/128", "Builder"));
        assert_eq!(Head::of(&Profile { skin_hash: Some("c3".into()), ..profile(None) }, Some("c3")), None);
        assert_eq!(Head::of(&profile(None), None), None);
        assert_eq!(Head::of(&profile(Some("../broken")), None), None);
    }

    #[test]
    fn a_name_too_short_for_discord_is_quoted() {
        assert_eq!(playing("Я").details, "«Я»");
        assert_eq!(playing("Яя").details, "Яя");
    }

    #[test]
    fn the_launcher_speaks_the_language_of_the_player() {
        let choosing = Presence::of(Situation::Choosing, None, Language::Uk);
        assert_eq!((choosing.details.as_str(), choosing.state.as_str()), ("У лаунчері", "Обирає, у що пограти"));
        let downloading = Presence::of(Situation::Downloading { name: "Ocean Tales".into() }, None, Language::En);
        assert_eq!((downloading.state.as_str(), downloading.since), ("Downloading Ocean Tales", None));
    }
}