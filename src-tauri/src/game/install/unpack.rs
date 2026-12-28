use super::download::{has_size, write};
use super::version::AssetIndex;
use crate::game::failure::Failure;
use crate::game::folders::inside;
use std::fs::{self, File};
use std::io::Read;
use std::path::{Path, PathBuf};
use zip::ZipArchive;

const NATIVE_ENDINGS: [&str; 4] = ["dll", "so", "dylib", "jnilib"];

fn native_name(entry: &str) -> Option<&str> {
    let name = entry.rsplit("/").next()?;
    let (_, ending) = name.rsplit_once(".")?;
    NATIVE_ENDINGS.contains(&ending).then_some(name)
}

pub fn natives(jars: &[PathBuf], dir: &Path) -> Result<(), Failure> {
    fs::create_dir_all(dir)?;
    for jar in jars {
        let mut archive = ZipArchive::new(File::open(jar)?).map_err(|_| Failure::DownloadFailed)?;
        for index in 0..archive.len() {
            let mut entry = archive.by_index(index).map_err(|_| Failure::DownloadFailed)?;
            let Some(path) = entry.name().ok().and_then(|name| inside(dir, native_name(&name)?)) else { continue };
            if has_size(&path, entry.size()) {
                continue;
            }
            let mut content = Vec::new();
            entry.read_to_end(&mut content)?;
            write(&path, &content, false)?;
        }
    }
    Ok(())
}

pub fn assets(index: &AssetIndex, assets: &Path, id: &str, instance: &Path) -> Result<PathBuf, Failure> {
    let dir = if index.map_to_resources {
        instance.join("resources")
    } else {
        inside(&assets.join("virtual"), id).ok_or(Failure::DownloadFailed)?
    };
    if index.map_to_resources || index.is_virtual {
        for (name, asset) in &index.objects {
            let Some((path, source)) = inside(&dir, name).zip(asset.path(assets)) else { continue };
            if !has_size(&path, asset.size) {
                write(&path, &fs::read(source)?, false)?;
            }
        }
    }
    Ok(dir)
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;
    use std::io::Write;
    use uuid::Uuid;
    use zip::ZipWriter;
    use zip::write::SimpleFileOptions;

    #[test]
    fn takes_only_native_files_out_of_a_library() {
        let dir = std::env::temp_dir().join(format!("pufferly-{}", Uuid::new_v4()));
        fs::create_dir_all(&dir).unwrap();
        let jar = dir.join("lwjgl.jar");
        let mut writer = ZipWriter::new(File::create(&jar).unwrap());
        for name in ["lwjgl64.dll", "../../evil.dll", "META-INF/MANIFEST.MF"] {
            writer.start_file(name, SimpleFileOptions::default()).unwrap();
            writer.write_all(b"abc").unwrap();
        }
        writer.finish().unwrap();
        let out = dir.join("a").join("natives");
        natives(&[jar], &out).unwrap();
        let mut names: Vec<_> = fs::read_dir(&out).unwrap().map(|file| file.unwrap().file_name()).collect();
        names.sort_unstable();
        assert_eq!(names, ["evil.dll", "lwjgl64.dll"]);
        assert!(!dir.join("evil.dll").exists());
        fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn lays_out_the_sounds_of_an_old_version() {
        let dir = std::env::temp_dir().join(format!("pufferly-{}", Uuid::new_v4()));
        let hash = "0123456789abcdef0123456789abcdef01234567";
        write(&dir.join("objects").join("01").join(hash), b"ogg", false).unwrap();
        let index = |kind: &str| serde_json::from_value(json!({ kind: true, "objects": { "sound/a.ogg": { "hash": hash, "size": 3 } } })).unwrap();
        let shared = assets(&index("virtual"), &dir, "legacy", &dir.join("world")).unwrap();
        assert!(shared == dir.join("virtual").join("legacy") && has_size(&shared.join("sound").join("a.ogg"), 3));
        let own = assets(&index("map_to_resources"), &dir, "pre-1.6", &dir.join("world")).unwrap();
        assert!(has_size(&own.join("sound").join("a.ogg"), 3) && own.starts_with(dir.join("world")));
        fs::remove_dir_all(dir).unwrap();
    }
}