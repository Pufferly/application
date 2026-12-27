use std::fs::{self, File};
use std::io::{self, Write};
use std::path::{Path, PathBuf};
use std::sync::{Mutex, PoisonError};
use tauri::{AppHandle, Manager};

const DRAFT_ENDING: &str = ".new";

static WRITING: Mutex<()> = Mutex::new(());

pub fn path_of(app: &AppHandle, name: &str) -> Option<PathBuf> {
    app.path().app_data_dir().ok().map(|dir| dir.join(name))
}

fn draft_of(path: &Path) -> PathBuf {
    let mut draft = path.as_os_str().to_owned();
    draft.push(DRAFT_ENDING);
    draft.into()
}

fn write_whole(path: &Path, content: &[u8]) -> io::Result<()> {
    let mut file = File::create(path)?;
    file.write_all(content)?;
    file.sync_all()
}

pub fn save(path: &Path, content: impl AsRef<[u8]>) -> io::Result<()> {
    let _turn = WRITING.lock().unwrap_or_else(PoisonError::into_inner);
    if let Some(dir) = path.parent() {
        fs::create_dir_all(dir)?;
    }
    let draft = draft_of(path);
    write_whole(&draft, content.as_ref()).and_then(|()| fs::rename(&draft, path)).inspect_err(|_| {
        let _ = fs::remove_file(&draft);
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use uuid::Uuid;

    #[test]
    fn replaces_the_file_and_leaves_no_draft() {
        let dir = std::env::temp_dir().join(format!("pufferly-{}", Uuid::new_v4()));
        let path = dir.join("inner").join("links.json");
        save(&path, "a longer first text").unwrap();
        save(&path, "second").unwrap();
        assert_eq!(fs::read_to_string(&path).unwrap(), "second");
        assert!(!draft_of(&path).exists());
        fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn keeps_the_old_file_when_the_new_one_cannot_be_written() {
        let dir = std::env::temp_dir().join(format!("pufferly-{}", Uuid::new_v4()));
        let path = dir.join("links.json");
        save(&path, "old").unwrap();
        fs::create_dir(draft_of(&path)).unwrap();
        assert!(save(&path, "new").is_err());
        assert_eq!(fs::read_to_string(&path).unwrap(), "old");
        fs::remove_dir_all(dir).unwrap();
    }
}