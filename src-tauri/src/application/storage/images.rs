use super::files;
use std::{fs, io};
use std::path::PathBuf;
use tauri::AppHandle;
use uuid::Uuid;

pub struct SavedImages {
    dir: PathBuf
}

impl SavedImages {
    pub fn of(app: &AppHandle, dir_name: &str) -> Option<Self> {
        files::path_of(app, dir_name).map(|dir| Self { dir })
    }

    #[cfg(test)]
    pub fn in_dir(dir: PathBuf) -> Self {
        Self { dir }
    }

    pub fn read(&self, id: Uuid) -> Option<String> {
        fs::read_to_string(self.dir.join(id.to_string())).ok().filter(|image| image.starts_with("data:image/"))
    }

    pub fn save(&self, id: Uuid, image: &str) -> io::Result<()> {
        files::save(&self.dir.join(id.to_string()), image)
    }

    pub fn remove(&self, id: Uuid) {
        let _ = fs::remove_file(self.dir.join(id.to_string()));
    }

    pub fn keep(&self, ids: &[Uuid]) {
        let Ok(files) = fs::read_dir(&self.dir) else { return };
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
    fn keeps_only_the_images_in_use() {
        let dir = std::env::temp_dir().join(format!("pufferly-{}", Uuid::new_v4()));
        let images = SavedImages::in_dir(dir.clone());
        let (current, old) = (Uuid::new_v4(), Uuid::new_v4());
        images.save(current, "data:image/webp;base64,AA==").unwrap();
        images.save(old, "data:image/webp;base64,AA==").unwrap();
        images.keep(&[current]);
        assert!(images.read(current).is_some() && images.read(old).is_none());
        fs::write(dir.join(current.to_string()), "broken").unwrap();
        assert!(images.read(current).is_none());
        fs::remove_dir_all(dir).unwrap();
    }
}