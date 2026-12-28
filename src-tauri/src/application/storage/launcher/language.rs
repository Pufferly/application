use crate::application::storage::files;
use serde::{Deserialize, Serialize};
use std::path::Path;
use std::{fs, io};
use tauri::{AppHandle, Manager};

const FILE_NAME: &str = "language";

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Deserialize, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum Language {
    #[default]
    En,
    Ru,
    Uk
}

impl Language {
    pub fn code(self) -> &'static str {
        match self {
            Self::En => "en",
            Self::Ru => "ru",
            Self::Uk => "uk"
        }
    }

    pub fn game_code(self) -> &'static str {
        match self {
            Self::En => "en_us",
            Self::Ru => "ru_ru",
            Self::Uk => "uk_ua"
        }
    }

    fn from_locale(locale: &str) -> Option<Self> {
        let code = locale.split(|char: char| "-_.".contains(char)).next()?;
        [Self::En, Self::Ru, Self::Uk].into_iter().find(|language| language.code().eq_ignore_ascii_case(code))
    }
}

fn read(data_dir: &Path) -> Option<Language> {
    fs::read_to_string(data_dir.join(FILE_NAME)).ok().and_then(|text| Language::from_locale(text.trim()))
}

fn write(data_dir: &Path, language: Language) -> io::Result<()> {
    files::save(&data_dir.join(FILE_NAME), language.code())
}

fn preferred(locales: impl IntoIterator<Item = String>) -> Language {
    locales.into_iter().find_map(|locale| Language::from_locale(&locale)).unwrap_or_default()
}

pub fn current(app: &AppHandle) -> Language {
    let saved = app.path().app_data_dir().ok().and_then(|dir| read(&dir));
    saved.unwrap_or_else(|| preferred(sys_locale::get_locales()))
}

pub fn save(app: &AppHandle, language: Language) {
    if let Ok(dir) = app.path().app_data_dir() {
        let _ = write(&dir, language);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn preferred_of(locales: &[&str]) -> Language {
        preferred(locales.iter().map(ToString::to_string))
    }

    #[test]
    fn starts_in_the_first_known_language_of_the_system() {
        assert_eq!(preferred_of(&["uk-UA", "ru-RU"]), Language::Uk);
        assert_eq!(preferred_of(&["pl-PL", "ru_RU.UTF-8"]), Language::Ru);
        assert_eq!(preferred_of(&["pl-PL"]), Language::En);
        assert_eq!(preferred_of(&[]), Language::En);
    }

    #[test]
    fn remembers_the_choice_until_the_file_is_broken() {
        let dir = std::env::temp_dir().join(format!("pufferly-{}", uuid::Uuid::new_v4()));
        assert_eq!(read(&dir), None);
        write(&dir, Language::Uk).unwrap();
        assert_eq!(read(&dir), Some(Language::Uk));
        fs::write(dir.join(FILE_NAME), "broken").unwrap();
        assert_eq!(read(&dir), None);
        fs::remove_dir_all(dir).unwrap();
    }
}