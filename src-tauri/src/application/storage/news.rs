use super::language::Language;
use serde::Serialize;
use serde::de::DeserializeOwned;
use std::fs;
use std::path::{Path, PathBuf};
use tauri::{AppHandle, Manager};
use uuid::Uuid;

const DIR_NAME: &str = "news";
const IMAGES_DIR_NAME: &str = "images";
const READS_FILE_NAME: &str = "reads.json";

pub struct SavedNews {
    dir: PathBuf
}

fn read<T: DeserializeOwned>(path: &Path) -> Option<T> {
    serde_json::from_slice(&fs::read(path).ok()?).ok()
}

fn save(path: &Path, content: impl AsRef<[u8]>) {
    let _ = path.parent().map(fs::create_dir_all);
    let _ = fs::write(path, content);
}

fn save_json<T: Serialize>(path: &Path, value: &T) {
    if let Ok(text) = serde_json::to_vec(value) {
        save(path, text);
    }
}

impl SavedNews {
    pub fn of(app: &AppHandle) -> Option<Self> {
        app.path().app_data_dir().ok().map(|dir| Self { dir: dir.join(DIR_NAME) })
    }

    fn page_path(&self, locale: Language) -> PathBuf {
        self.dir.join(format!("{}.json", locale.code()))
    }

    fn image_path(&self, id: Uuid) -> PathBuf {
        self.dir.join(IMAGES_DIR_NAME).join(id.to_string())
    }

    pub fn page<T: DeserializeOwned>(&self, locale: Language) -> Option<T> {
        read(&self.page_path(locale))
    }

    pub fn save_page<T: Serialize>(&self, locale: Language, page: &T) {
        save_json(&self.page_path(locale), page);
    }

    pub fn reads<T: DeserializeOwned>(&self) -> Option<T> {
        read(&self.dir.join(READS_FILE_NAME))
    }

    pub fn save_reads<T: Serialize>(&self, reads: &T) {
        save_json(&self.dir.join(READS_FILE_NAME), reads);
    }

    pub fn image(&self, id: Uuid) -> Option<String> {
        fs::read_to_string(self.image_path(id)).ok().filter(|image| image.starts_with("data:image/"))
    }

    pub fn save_image(&self, id: Uuid, image: &str) {
        save(&self.image_path(id), image);
    }

    pub fn keep_images(&self, ids: &[Uuid]) {
        let Ok(files) = fs::read_dir(self.dir.join(IMAGES_DIR_NAME)) else { return };
        for file in files.flatten() {
            let id = file.file_name().to_str().and_then(|name| name.parse().ok());
            if !id.is_some_and(|id| ids.contains(&id)) {
                let _ = fs::remove_file(file.path());
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn keeps_news_for_the_time_without_a_connection() {
        let saved = SavedNews { dir: std::env::temp_dir().join(format!("pufferly-{}", Uuid::new_v4())) };
        assert_eq!(saved.page::<Vec<u8>>(Language::Ru), None);
        saved.save_page(Language::Ru, &vec![1, 2]);
        assert_eq!(saved.page::<Vec<u8>>(Language::Ru), Some(vec![1, 2]));
        assert_eq!(saved.page::<Vec<u8>>(Language::Uk), None);
        fs::write(saved.page_path(Language::Ru), "broken").unwrap();
        assert_eq!(saved.page::<Vec<u8>>(Language::Ru), None);
        let (current, old) = (Uuid::new_v4(), Uuid::new_v4());
        saved.save_image(current, "data:image/webp;base64,AA==");
        saved.save_image(old, "data:image/webp;base64,AA==");
        saved.keep_images(&[current]);
        assert!(saved.image(current).is_some() && saved.image(old).is_none());
        fs::remove_dir_all(saved.dir).unwrap();
    }
}