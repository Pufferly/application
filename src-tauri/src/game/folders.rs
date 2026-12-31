use crate::minecraft::loaders::Loader;
use std::path::{Component, Path, PathBuf};
use tauri::{AppHandle, Manager};
use uuid::Uuid;

#[derive(Clone)]
pub struct Folders {
    root: PathBuf
}

impl Folders {
    pub fn of(app: &AppHandle) -> Option<Self> {
        app.path().app_data_dir().ok().map(Self::in_dir)
    }

    pub fn in_dir(root: PathBuf) -> Self {
        Self { root }
    }

    pub fn version(&self, version: &str) -> PathBuf {
        self.root.join("versions").join(version)
    }

    pub fn natives(&self, version: &str) -> PathBuf {
        self.version(version).join("natives")
    }

    pub fn client(&self, version: &str) -> PathBuf {
        self.version(version).join(format!("{version}.jar"))
    }

    pub fn loader(&self, minecraft: &str, loader: Loader, version: &str) -> PathBuf {
        self.version(minecraft).join(format!("{}-{version}", loader.name())).with_added_extension("json")
    }

    pub fn building(&self) -> PathBuf {
        self.root.join("building")
    }

    pub fn installing(&self) -> PathBuf {
        self.root.join("installing")
    }

    pub fn libraries(&self) -> PathBuf {
        self.root.join("libraries")
    }

    pub fn assets(&self) -> PathBuf {
        self.root.join("assets")
    }

    pub fn java(&self) -> PathBuf {
        self.root.join("java")
    }

    pub fn clearing(&self) -> PathBuf {
        self.root.join("clearing")
    }

    pub fn downloaded(&self) -> [PathBuf; 5] {
        [self.root.join("versions"), self.libraries(), self.assets(), self.java(), self.building()]
    }

    pub fn instance(&self, id: Uuid) -> PathBuf {
        self.root.join("instances").join(id.to_string())
    }
}

pub fn inside(dir: &Path, name: &str) -> Option<PathBuf> {
    let path = Path::new(name);
    let is_safe = !name.is_empty() && !name.contains("\\") && path.components().all(|part| matches!(part, Component::Normal(_)));
    is_safe.then(|| dir.join(path))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn keeps_every_file_inside_its_folder() {
        let dir = Path::new("libraries");
        assert_eq!(inside(dir, "org/a/a.jar"), Some(dir.join("org").join("a").join("a.jar")));
        for name in ["", "../a.jar", "org/../../a.jar", "/a.jar", "org\\..\\a.jar"] {
            assert_eq!(inside(dir, name), None);
        }
        #[cfg(windows)]
        assert_eq!(inside(dir, "C:/a.jar"), None);
    }
}