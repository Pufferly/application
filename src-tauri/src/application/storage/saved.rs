use super::files;
use serde::Serialize;
use serde::de::DeserializeOwned;
use std::fs;
use std::marker::PhantomData;
use std::path::Path;
use tauri::AppHandle;

pub struct Saved<T> {
    name: &'static str,
    content: PhantomData<fn() -> T>
}

impl<T: Serialize + DeserializeOwned> Saved<T> {
    pub const fn file(name: &'static str) -> Self {
        Self { name, content: PhantomData }
    }

    pub fn read(&self, app: &AppHandle) -> Option<T> {
        read_json(&files::path_of(app, self.name)?)
    }

    pub fn save(&self, app: &AppHandle, value: &T) {
        if let Some(path) = files::path_of(app, self.name) {
            save_json(&path, value);
        }
    }

    pub fn remove(&self, app: &AppHandle) {
        if let Some(path) = files::path_of(app, self.name) {
            let _ = fs::remove_file(path);
        }
    }
}

fn read_json<T: DeserializeOwned>(path: &Path) -> Option<T> {
    serde_json::from_slice(&fs::read(path).ok()?).ok()
}

fn save_json<T: Serialize>(path: &Path, value: &T) {
    if let Ok(text) = serde_json::to_vec(value) {
        let _ = files::save(path, text);
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use uuid::Uuid;

    #[test]
    fn reads_what_was_saved_until_the_file_is_broken() {
        let path = std::env::temp_dir().join(format!("pufferly-{}", Uuid::new_v4()));
        assert_eq!(read_json::<Vec<u8>>(&path), None);
        save_json(&path, &vec![1, 2]);
        assert_eq!(read_json::<Vec<u8>>(&path), Some(vec![1, 2]));
        fs::write(&path, "broken").unwrap();
        assert_eq!(read_json::<Vec<u8>>(&path), None);
        fs::remove_file(path).unwrap();
    }
}