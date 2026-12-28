use crate::game::failure::Failure;
use std::fs::File;
use std::io::Read;
use std::path::{Path, PathBuf};
use zip::ZipArchive;

pub struct Installer {
    pub path: PathBuf
}

fn entry_of(archive: &Path, entry: &str) -> Option<Vec<u8>> {
    let mut archive = ZipArchive::new(File::open(archive).ok()?).ok()?;
    let mut content = Vec::new();
    archive.by_name(entry.trim_start_matches("/")).ok()?.read_to_end(&mut content).ok()?;
    Some(content)
}

impl Installer {
    pub fn read(&self, entry: &str) -> Option<Vec<u8>> {
        entry_of(&self.path, entry)
    }
}

pub fn main_class(jar: &Path) -> Result<String, Failure> {
    let manifest = entry_of(jar, "META-INF/MANIFEST.MF").ok_or(Failure::LoaderFailed)?;
    let manifest = String::from_utf8_lossy(&manifest);
    let class = manifest.lines().find_map(|line| line.strip_prefix("Main-Class:"));
    class.map(|class| class.trim().into()).ok_or(Failure::LoaderFailed)
}