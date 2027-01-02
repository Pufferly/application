mod arguments;
mod closing;
mod memory;
mod options;
pub mod player;
pub mod process;

pub use arguments::{SEPARATOR, fill};
pub use options::skip_welcome;
pub use process::{FOREIGN_SETTINGS, hide_console};

use super::folders::{Folders, inside};
use super::install::Installed;
use crate::application::storage::launcher::settings::{Settings, most_ram_mb};
use crate::instances::Instance;
use arguments::Launch;
use player::Player;

pub fn arguments_of(folders: &Folders, instance: &Instance, installed: &Installed, player: &Player, settings: &Settings) -> Vec<String> {
    let version = instance.minecraft_version.as_str();
    let (client, natives, libraries, assets) = (folders.client(version), folders.natives(version), folders.libraries(), folders.assets());
    let details = &installed.details;
    let jars = details.used_libraries().filter_map(|library| inside(&libraries, library.path()?));
    let log_settings = details.log_file(&assets).map(|file| file.path);
    let launch = Launch {
        details,
        version,
        player,
        classpath: jars.chain([client.clone()]).map(|path| path.to_string_lossy().into_owned()).collect(),
        client: &client,
        natives: &natives,
        libraries: &libraries,
        assets: &assets,
        game_assets: &installed.game_assets,
        instance: &folders.instance(instance.id),
        log_settings: log_settings.as_deref(),
        ram_mb: if settings.is_ram_auto { memory::enough_mb(version, instance.loader_version.is_some(), most_ram_mb()) } else { settings.ram_mb },
        size: (!settings.is_fullscreen).then_some((settings.window_width, settings.window_height))
    };
    launch.arguments()
}