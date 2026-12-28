use super::files;
use serde::Serialize;
use serde::de::DeserializeOwned;
use std::fs;
use std::io;
use std::marker::PhantomData;
use std::path::Path;
use std::sync::{Mutex, PoisonError};
use tauri::AppHandle;

const BROKEN_ENDING: &str = "broken";

static CHANGING: Mutex<()> = Mutex::new(());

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

    pub fn change<R>(&self, app: &AppHandle, change: impl FnOnce(&mut T) -> R) -> io::Result<R>
    where
        T: Default
    {
        let path = files::path_of(app, self.name).ok_or(io::ErrorKind::NotFound)?;
        change_json(&path, change)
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

fn change_json<T: Serialize + DeserializeOwned + Default, R>(path: &Path, change: impl FnOnce(&mut T) -> R) -> io::Result<R> {
    let _turn = CHANGING.lock().unwrap_or_else(PoisonError::into_inner);
    let mut value = match fs::read(path) {
        Ok(text) => match serde_json::from_slice(&text) {
            Ok(value) => value,
            Err(_) => {
                fs::rename(path, path.with_added_extension(BROKEN_ENDING))?;
                T::default()
            }
        },
        Err(error) if error.kind() == io::ErrorKind::NotFound => T::default(),
        Err(error) => return Err(error)
    };
    let result = change(&mut value);
    files::save(path, serde_json::to_vec(&value)?)?;
    Ok(result)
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

    #[test]
    fn changes_the_file_and_puts_a_broken_one_aside() {
        let path = std::env::temp_dir().join(format!("pufferly-{}", Uuid::new_v4()));
        change_json(&path, |list: &mut Vec<u8>| list.push(1)).unwrap();
        change_json(&path, |list: &mut Vec<u8>| list.push(2)).unwrap();
        assert_eq!(read_json::<Vec<u8>>(&path), Some(vec![1, 2]));
        fs::write(&path, "broken").unwrap();
        change_json(&path, |list: &mut Vec<u8>| list.push(3)).unwrap();
        assert_eq!(read_json::<Vec<u8>>(&path), Some(vec![3]));
        let aside = path.with_added_extension(BROKEN_ENDING);
        assert_eq!(fs::read_to_string(&aside).unwrap(), "broken");
        fs::remove_file(path).unwrap();
        fs::remove_file(aside).unwrap();
    }
}