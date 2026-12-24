use super::files::{read_json, save_json};
use super::images::SavedImages;
use serde::Serialize;
use serde::de::DeserializeOwned;
use std::path::PathBuf;
use tauri::{AppHandle, Manager};

const DIR_NAME: &str = "holidays";
const LIST_FILE_NAME: &str = "list.json";
const IMAGES_DIR_NAME: &str = "images";

pub struct SavedHolidays {
    dir: PathBuf
}

impl SavedHolidays {
    pub fn of(app: &AppHandle) -> Option<Self> {
        app.path().app_data_dir().ok().map(|dir| Self { dir: dir.join(DIR_NAME) })
    }

    pub fn list<T: DeserializeOwned>(&self) -> Option<T> {
        read_json(&self.dir.join(LIST_FILE_NAME))
    }

    pub fn save_list<T: Serialize>(&self, list: &T) {
        save_json(&self.dir.join(LIST_FILE_NAME), list);
    }

    pub fn images(&self) -> SavedImages {
        SavedImages::in_dir(self.dir.join(IMAGES_DIR_NAME))
    }
}