use super::files::{read_json, save_json};
use super::images::SavedImages;
use super::language::Language;
use serde::Serialize;
use serde::de::DeserializeOwned;
use std::path::PathBuf;
use tauri::{AppHandle, Manager};

const DIR_NAME: &str = "news";
const IMAGES_DIR_NAME: &str = "images";
const READS_FILE_NAME: &str = "reads.json";

pub struct SavedNews {
    dir: PathBuf
}

impl SavedNews {
    pub fn of(app: &AppHandle) -> Option<Self> {
        app.path().app_data_dir().ok().map(|dir| Self { dir: dir.join(DIR_NAME) })
    }

    fn page_path(&self, locale: Language) -> PathBuf {
        self.dir.join(format!("{}.json", locale.code()))
    }

    pub fn page<T: DeserializeOwned>(&self, locale: Language) -> Option<T> {
        read_json(&self.page_path(locale))
    }

    pub fn save_page<T: Serialize>(&self, locale: Language, page: &T) {
        save_json(&self.page_path(locale), page);
    }

    pub fn reads<T: DeserializeOwned>(&self) -> Option<T> {
        read_json(&self.dir.join(READS_FILE_NAME))
    }

    pub fn save_reads<T: Serialize>(&self, reads: &T) {
        save_json(&self.dir.join(READS_FILE_NAME), reads);
    }

    pub fn images(&self) -> SavedImages {
        SavedImages::in_dir(self.dir.join(IMAGES_DIR_NAME))
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::fs;
    use uuid::Uuid;

    #[test]
    fn keeps_news_for_the_time_without_a_connection() {
        let saved = SavedNews { dir: std::env::temp_dir().join(format!("pufferly-{}", Uuid::new_v4())) };
        assert_eq!(saved.page::<Vec<u8>>(Language::Ru), None);
        saved.save_page(Language::Ru, &vec![1, 2]);
        assert_eq!(saved.page::<Vec<u8>>(Language::Ru), Some(vec![1, 2]));
        assert_eq!(saved.page::<Vec<u8>>(Language::Uk), None);
        fs::write(saved.page_path(Language::Ru), "broken").unwrap();
        assert_eq!(saved.page::<Vec<u8>>(Language::Ru), None);
        fs::remove_dir_all(saved.dir).unwrap();
    }
}