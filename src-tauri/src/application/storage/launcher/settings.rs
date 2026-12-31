use crate::application::storage::saved::Saved;
use crate::system::memory;
use serde::{Deserialize, Serialize};
use std::ops::RangeInclusive;

pub const SETTINGS: Saved<Settings> = Saved::file("settings.json");

const RAM_STEP_MB: u64 = 256;
const RAM_MB: RangeInclusive<u64> = 512..=32_768;
const USUAL_RAM_MB: u64 = 4096;
const WINDOW_WIDTH: RangeInclusive<u64> = 800..=7680;
const WINDOW_HEIGHT: RangeInclusive<u64> = 600..=4320;

#[derive(Clone, Copy, Debug, Default, PartialEq, Deserialize, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum AfterLaunch {
    #[default]
    Minimize,
    Close,
    Nothing
}

#[derive(Clone, Debug, PartialEq, Deserialize, Serialize)]
#[serde(rename_all = "camelCase", default)]
pub struct Settings {
    pub is_ram_auto: bool,
    pub ram_mb: u64,
    pub window_width: u64,
    pub window_height: u64,
    pub is_fullscreen: bool,
    pub after_launch: AfterLaunch,
    pub is_discord_status_enabled: bool
}

impl Default for Settings {
    fn default() -> Self {
        Self {
            is_ram_auto: true,
            ram_mb: USUAL_RAM_MB,
            window_width: 1280,
            window_height: 720,
            is_fullscreen: false,
            after_launch: AfterLaunch::default(),
            is_discord_status_enabled: true
        }
    }
}

fn within(value: u64, range: RangeInclusive<u64>) -> u64 {
    value.clamp(*range.start(), *range.end())
}

pub fn most_ram_mb() -> u64 {
    let total = memory::total_mb().unwrap_or(*RAM_MB.end());
    within(total / RAM_STEP_MB * RAM_STEP_MB, RAM_MB)
}

impl Settings {
    pub fn checked(self, most_ram_mb: u64) -> Self {
        Self {
            ram_mb: within(self.ram_mb, *RAM_MB.start()..=most_ram_mb),
            window_width: within(self.window_width, WINDOW_WIDTH),
            window_height: within(self.window_height, WINDOW_HEIGHT),
            ..self
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn keeps_only_possible_values() {
        let settings = Settings { ram_mb: 64_000, window_width: 1, window_height: 99_999, ..Settings::default() }.checked(16_384);
        assert_eq!((settings.ram_mb, settings.window_width, settings.window_height), (16_384, 800, 4320));
        assert_eq!(Settings::default().checked(16_384), Settings::default());
        assert_eq!(Settings::default().checked(2048).ram_mb, 2048);
    }

    #[test]
    fn fills_in_what_an_older_file_does_not_have() {
        let settings: Settings = serde_json::from_value(json!({ "afterLaunch": "close" })).unwrap();
        assert_eq!(settings, Settings { after_launch: AfterLaunch::Close, ..Settings::default() });
    }
}