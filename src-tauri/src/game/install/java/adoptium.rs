use crate::game::failure::Failure;
use crate::game::folders::inside;
use crate::game::install::download::{Download, GameFile, write};
use crate::minecraft::versions;
use flate2::read::GzDecoder;
use serde::Deserialize;
use std::fs::{self, File};
use std::io::Read;
use std::path::{Path, PathBuf};
use tar::EntryType;
use zip::ZipArchive;

const API_URL: &str = "https://api.adoptium.net/v3/assets/latest";
const EXECUTABLE: &str = if cfg!(windows) {
    "bin/java.exe"
} else if cfg!(target_os = "macos") {
    "Contents/Home/bin/java"
} else {
    "bin/java"
};

#[derive(Deserialize)]
struct Release {
    binary: Binary
}

#[derive(Deserialize)]
struct Binary {
    package: Package
}

#[derive(Deserialize)]
struct Package {
    link: String,
    checksum: String,
    size: u64
}

pub struct Build {
    major: u32,
    os: &'static str,
    arch: &'static str
}

impl Build {
    pub fn of(platform: &str, major: u32) -> Option<Self> {
        let (os, arch) = match platform {
            "windows-x64" => ("windows", "x64"),
            "windows-arm64" => ("windows", "aarch64"),
            "windows-x86" => ("windows", "x86"),
            "mac-os" => ("mac", "x64"),
            "mac-os-arm64" => ("mac", "aarch64"),
            "linux" => ("linux", "x64"),
            _ => return None
        };
        let major = if major == 16 { 17 } else { major };
        Some(Self { major, os, arch })
    }

    fn url(&self) -> String {
        let Self { major, os, arch } = self;
        format!("{API_URL}/{major}/hotspot?architecture={arch}&image_type=jre&os={os}&vendor=eclipse")
    }

    fn archive(&self, java: &Path) -> Archive {
        let Self { major, os, arch } = self;
        let dir = java.join(format!("adoptium-{major}-{os}-{arch}"));
        let ending = if *os == "windows" { "zip" } else { "tar.gz" };
        Archive { path: dir.with_added_extension(ending), dir }
    }

    pub fn installed(&self, java: &Path) -> Option<PathBuf> {
        let archive = self.archive(java);
        let executable = archive.executable();
        (executable.is_file() && !archive.path.exists()).then_some(executable)
    }

    pub async fn find(&self, java: &Path) -> Result<(Archive, GameFile), Failure> {
        let releases: Vec<Release> = versions::load(&self.url()).await?;
        let Package { link, checksum, size } = releases.into_iter().next().ok_or(Failure::JavaUnavailable)?.binary.package;
        let archive = self.archive(java);
        let file = GameFile::new(archive.path.clone(), Download { url: link, checksum, size });
        Ok((archive, file))
    }
}

pub struct Archive {
    path: PathBuf,
    dir: PathBuf
}

impl Archive {
    pub fn executable(&self) -> PathBuf {
        self.dir.join(EXECUTABLE)
    }

    fn place(&self, name: &str) -> Option<PathBuf> {
        let (_, name) = name.split_once("/")?;
        inside(&self.dir, name)
    }

    fn unpack_zip(&self) -> Result<(), Failure> {
        let mut archive = ZipArchive::new(File::open(&self.path)?).map_err(|_| Failure::DownloadFailed)?;
        for index in 0..archive.len() {
            let mut entry = archive.by_index(index).map_err(|_| Failure::DownloadFailed)?;
            let Some(path) = entry.name().ok().and_then(|name| self.place(&name)) else { continue };
            if entry.is_file() {
                let mut content = Vec::new();
                entry.read_to_end(&mut content)?;
                write(&path, &content, false)?;
            }
        }
        Ok(())
    }

    fn unpack_tar(&self) -> Result<(), Failure> {
        let mut archive = tar::Archive::new(GzDecoder::new(File::open(&self.path)?));
        for entry in archive.entries()? {
            let mut entry = entry?;
            let Some(path) = entry.path()?.to_str().and_then(|name| self.place(name)) else { continue };
            if entry.header().entry_type() == EntryType::Regular {
                let is_executable = entry.header().mode()? & 0o111 != 0;
                let mut content = Vec::new();
                entry.read_to_end(&mut content)?;
                write(&path, &content, is_executable)?;
            }
        }
        Ok(())
    }

    pub fn unpack(&self) -> Result<(), Failure> {
        if self.path.extension().is_some_and(|ending| ending == "zip") {
            self.unpack_zip()?;
        } else {
            self.unpack_tar()?;
        }
        if !self.executable().is_file() {
            return Err(Failure::JavaUnavailable);
        }
        Ok(fs::remove_file(&self.path)?)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use flate2::Compression;
    use flate2::write::GzEncoder;
    use std::io::Write;
    use tar::Header;
    use uuid::Uuid;
    use zip::ZipWriter;
    use zip::write::SimpleFileOptions;

    fn names() -> [String; 2] {
        [format!("jdk-21-jre/{EXECUTABLE}"), "jdk-21-jre/../../evil".into()]
    }

    fn zip(path: &Path) {
        let mut writer = ZipWriter::new(File::create(path).unwrap());
        for name in names() {
            writer.start_file(name, SimpleFileOptions::default()).unwrap();
            writer.write_all(b"java").unwrap();
        }
        writer.finish().unwrap();
    }

    fn tar_gz(path: &Path) {
        let mut writer = tar::Builder::new(GzEncoder::new(File::create(path).unwrap(), Compression::fast()));
        for name in names() {
            let mut header = Header::new_gnu();
            header.as_old_mut().name[..name.len()].copy_from_slice(name.as_bytes());
            header.set_size(4);
            header.set_mode(0o755);
            header.set_cksum();
            writer.append(&header, &b"java"[..]).unwrap();
        }
        writer.into_inner().unwrap().finish().unwrap();
    }

    #[test]
    fn java_is_installed_only_after_the_whole_archive_is_unpacked() {
        let root = std::env::temp_dir().join(format!("pufferly-{}", Uuid::new_v4()));
        let java = root.join("java");
        fs::create_dir_all(&java).unwrap();
        for (platform, pack) in [("windows-x64", zip as fn(&Path)), ("linux", tar_gz)] {
            let build = Build::of(platform, 21).unwrap();
            let archive = build.archive(&java);
            pack(&archive.path);
            write(&archive.executable(), b"ja", false).unwrap();
            assert_eq!(build.installed(&java), None);
            archive.unpack().unwrap();
            assert_eq!(build.installed(&java), Some(archive.executable()));
            assert_eq!(fs::read(archive.executable()).unwrap(), b"java");
        }
        assert!(!root.join("evil").exists() && !java.join("evil").exists());
        fs::remove_dir_all(root).unwrap();
    }

    #[test]
    fn java_16_is_replaced_by_the_next_one_with_updates() {
        assert!(Build::of("mac-os", 16).unwrap().url().contains("/17/hotspot?architecture=x64&image_type=jre&os=mac"));
        assert!(Build::of("mac-os-arm64", 21).unwrap().url().contains("/21/hotspot?architecture=aarch64"));
    }
}