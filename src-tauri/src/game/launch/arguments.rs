use super::player::Player;
use crate::game::install::rules::{self, OS};
use crate::game::install::version::{Argument, Values, VersionDetails};
use std::collections::HashMap;
use std::path::Path;

pub const SEPARATOR: &str = if cfg!(windows) { ";" } else { ":" };
const PLACEHOLDER: &str = "${";
const CUSTOM_SIZE: &str = "has_custom_resolution";
const OLD_LAUNCH: &str = "net.minecraft.launchwrapper.Launch";
const SMOOTH_MEMORY: [&str; 7] = [
    "-XX:+UnlockExperimentalVMOptions",
    "-XX:+UseG1GC",
    "-XX:G1NewSizePercent=20",
    "-XX:G1ReservePercent=20",
    "-XX:MaxGCPauseMillis=50",
    "-XX:G1HeapRegionSize=32M",
    "-XX:+ParallelRefProcEnabled"
];
const FIRST_RAM_MB: u64 = 512;

pub struct Launch<'a> {
    pub details: &'a VersionDetails,
    pub version: &'a str,
    pub player: &'a Player,
    pub classpath: Vec<String>,
    pub client: &'a Path,
    pub natives: &'a Path,
    pub libraries: &'a Path,
    pub assets: &'a Path,
    pub game_assets: &'a Path,
    pub instance: &'a Path,
    pub log_settings: Option<&'a Path>,
    pub ram_mb: u64,
    pub size: Option<(u64, u64)>
}

fn text(path: &Path) -> String {
    path.to_string_lossy().into_owned()
}

pub fn fill(argument: &str, start: &str, values: &HashMap<&str, String>) -> String {
    let mut filled = String::with_capacity(argument.len());
    let mut rest = argument;
    while let Some((before, name, after)) = rest.split_once(start).and_then(|(before, tail)| tail.split_once("}").map(|(name, after)| (before, name, after))) {
        filled.push_str(before);
        filled.push_str(values.get(name).map_or("", String::as_str));
        rest = after;
    }
    filled + rest
}

fn chosen(arguments: &[Argument], features: &[&str]) -> Vec<String> {
    let mut chosen = Vec::new();
    for argument in arguments {
        match argument {
            Argument::Plain(value) => chosen.push(value.clone()),
            Argument::Ruled { rules, value } if rules::allow(rules, OS, features) => match value {
                Values::One(value) => chosen.push(value.clone()),
                Values::Many(values) => chosen.extend(values.iter().cloned())
            },
            Argument::Ruled { .. } => {}
        }
    }
    chosen
}

impl Launch<'_> {
    fn values(&self) -> HashMap<&'static str, String> {
        let (width, height) = self.size.unwrap_or_default();
        HashMap::from([
            ("natives_directory", text(self.natives)),
            ("library_directory", text(self.libraries)),
            ("classpath_separator", SEPARATOR.into()),
            ("classpath", self.classpath.join(SEPARATOR)),
            ("launcher_name", "Pufferly".into()),
            ("launcher_version", env!("CARGO_PKG_VERSION").into()),
            ("auth_player_name", self.player.name.clone()),
            ("auth_uuid", self.player.id.clone()),
            ("auth_access_token", self.player.access_token()),
            ("auth_session", self.player.old_session()),
            ("user_type", "msa".into()),
            ("user_properties", "{}".into()),
            ("version_name", self.version.into()),
            ("version_type", self.details.kind.clone()),
            ("game_directory", text(self.instance)),
            ("game_assets", text(self.game_assets)),
            ("assets_root", text(self.assets)),
            ("assets_index_name", self.details.asset_index.id.clone()),
            ("resolution_width", width.to_string()),
            ("resolution_height", height.to_string()),
            ("path", self.log_settings.map(text).unwrap_or_default())
        ])
    }

    fn java(&self, features: &[&str]) -> Vec<String> {
        let own = chosen(&self.details.arguments.jvm, features);
        if own.is_empty() {
            return ["-Djava.library.path=${natives_directory}", "-cp", "${classpath}"].map(Into::into).to_vec();
        }
        own
    }

    fn game(&self, features: &[&str]) -> Vec<String> {
        let mut game = match &self.details.minecraft_arguments {
            Some(arguments) => arguments.split_whitespace().map(Into::into).collect(),
            None => chosen(&self.details.arguments.game, features)
        };
        match self.size {
            Some(_) if game.iter().any(|argument| argument == "--width") => {}
            Some(_) => game.extend(["--width", "${resolution_width}", "--height", "${resolution_height}"].map(Into::into)),
            None => {
                game.push("--fullscreen".into());
                if self.details.main_class == OLD_LAUNCH {
                    game.push("true".into());
                }
            }
        }
        game
    }

    pub fn arguments(&self) -> Vec<String> {
        let features: &[&str] = if self.size.is_some() { &[CUSTOM_SIZE] } else { &[] };
        let values = self.values();
        let log_argument = self.log_settings.and(self.details.logging.client.as_ref()).map(|log| log.argument.clone());
        let mut arguments = vec![format!("-Xmx{}m", self.ram_mb), format!("-Xms{}m", self.ram_mb.min(FIRST_RAM_MB))];
        arguments.extend(SMOOTH_MEMORY.map(Into::into));
        arguments.push(format!("-Dminecraft.client.jar={}", text(self.client)));
        arguments.extend(log_argument.iter().chain(&self.java(features)).map(|argument| fill(argument, PLACEHOLDER, &values)));
        arguments.push(self.details.main_class.clone());
        arguments.extend(self.game(features).iter().map(|argument| fill(argument, PLACEHOLDER, &values)));
        arguments
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::{Value, json};

    fn arguments_for(token: Option<&str>, version: Value, size: Option<(u64, u64)>) -> Vec<String> {
        let source = json!({ "id": "19", "url": "", "sha1": "", "size": 1 });
        let mut details = json!({ "type": "release", "mainClass": "Main", "assetIndex": source, "downloads": { "client": source } });
        details.as_object_mut().unwrap().extend(version.as_object().unwrap().clone());
        let details = serde_json::from_value(details).unwrap();
        let player = Player { name: "builder".into(), id: "1".into(), token: token.map(Into::into) };
        let path = Path::new("x");
        let launch = Launch {
            details: &details, version: "1.21.4", player: &player, classpath: vec!["a".into(), "b".into()], client: path, natives: path,
            libraries: path, assets: path, game_assets: path, instance: path, log_settings: None, ram_mb: 2048, size
        };
        launch.arguments()
    }

    fn arguments(version: Value, size: Option<(u64, u64)>) -> Vec<String> {
        arguments_for(None, version, size)
    }

    fn after_main(arguments: &[String]) -> Vec<&str> {
        arguments.iter().map(String::as_str).skip_while(|argument| *argument != "Main").skip(1).collect()
    }

    #[test]
    fn a_new_version_takes_its_own_arguments() {
        let version = json!({ "arguments": {
            "jvm": ["-cp", "${classpath}"],
            "game": ["--username", "${auth_player_name}", { "rules": [{ "action": "allow", "features": { "is_demo_user": true } }], "value": "--demo" },
                { "rules": [{ "action": "allow", "features": { "has_custom_resolution": true } }], "value": ["--width", "${resolution_width}"] }]
        } });
        let sized = arguments(version.clone(), Some((1280, 720)));
        assert_eq!(after_main(&sized), ["--username", "builder", "--width", "1280"]);
        assert!(sized.starts_with(&["-Xmx2048m".into(), "-Xms512m".into()]) && sized.contains(&["a", "b"].join(SEPARATOR)));
        assert_eq!(after_main(&arguments(version, None)), ["--username", "builder", "--fullscreen"]);
    }

    #[test]
    fn an_old_version_gets_the_window_size_too() {
        let version = json!({ "minecraftArguments": "${auth_player_name} ${auth_session} --unknown ${nothing}" });
        let old = arguments(version, Some((1280, 720)));
        assert_eq!(after_main(&old), ["builder", "0", "--unknown", "", "--width", "1280", "--height", "720"]);
        assert!(old.contains(&"-Djava.library.path=x".into()));
    }

    #[test]
    fn a_microsoft_player_enters_with_the_token() {
        let version = json!({ "minecraftArguments": "${auth_access_token} ${auth_session}" });
        assert_eq!(after_main(&arguments_for(Some("key"), version.clone(), None))[..2], ["key", "token:key:1"]);
        assert_eq!(after_main(&arguments(version, None))[..2], ["0", "0"]);
    }

    #[test]
    fn leaves_an_unfinished_placeholder_alone() {
        assert_eq!(fill("a ${b", PLACEHOLDER, &HashMap::new()), "a ${b");
    }
}