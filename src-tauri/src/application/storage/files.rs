use serde::Serialize;
use serde::de::DeserializeOwned;
use std::fs;
use std::path::Path;

pub fn read_json<T: DeserializeOwned>(path: &Path) -> Option<T> {
    serde_json::from_slice(&fs::read(path).ok()?).ok()
}

pub fn save(path: &Path, content: impl AsRef<[u8]>) {
    let _ = path.parent().map(fs::create_dir_all);
    let _ = fs::write(path, content);
}

pub fn save_json<T: Serialize>(path: &Path, value: &T) {
    if let Ok(text) = serde_json::to_vec(value) {
        save(path, text);
    }
}