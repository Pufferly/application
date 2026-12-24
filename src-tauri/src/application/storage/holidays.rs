use super::files::{read_json, save_json};
use super::images::SavedImages;
use serde::de::DeserializeOwned;
use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;
use tauri::{AppHandle, Manager};
use uuid::Uuid;

const DIR_NAME: &str = "holidays";
const LIST_FILE_NAME: &str = "list.json";
const IMAGES_DIR_NAME: &str = "images";
const ICON_NAME: &str = "icon.json";
const ICON_FILE_NAME: &str = "icon.ico";

#[derive(PartialEq, Deserialize, Serialize)]
pub struct SavedIcon {
    pub id: Uuid,
    pub until: u64
}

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

    pub fn icon(&self) -> Option<SavedIcon> {
        read_json(&self.dir.join(ICON_NAME))
    }

    pub fn icon_path(&self) -> PathBuf {
        self.dir.join(ICON_FILE_NAME)
    }

    pub fn save_icon(&self, icon: &SavedIcon, content: &[u8]) -> bool {
        let is_written = fs::create_dir_all(&self.dir).is_ok() && fs::write(self.icon_path(), content).is_ok();
        if is_written {
            save_json(&self.dir.join(ICON_NAME), icon);
        }
        is_written
    }

    pub fn forget_icon(&self) {
        let _ = fs::remove_file(self.dir.join(ICON_NAME));
        let _ = fs::remove_file(self.icon_path());
    }
}