use crate::application::storage::images::SavedImages;
use crate::backend::api::ApiError;
use base64::Engine;
use base64::prelude::BASE64_STANDARD;
use std::io;
use tauri::AppHandle;
use uuid::Uuid;

pub const COVERS_DIR: &str = "covers";
const COVER_KIND: &str = "data:image/jpeg;base64,";
const LARGEST_COVER: usize = 4 * 1024 * 1024;
const JPEG_START: [u8; 3] = [0xFF, 0xD8, 0xFF];

fn is_cover(image: &str) -> bool {
    image.len() <= LARGEST_COVER
        && image.strip_prefix(COVER_KIND).and_then(|content| BASE64_STANDARD.decode(content).ok()).is_some_and(|content| content.starts_with(&JPEG_START))
}

pub fn covers_of(app: &AppHandle, new_cover: Option<&str>) -> Result<SavedImages, ApiError> {
    if new_cover.is_some_and(|cover| !is_cover(cover)) {
        return Err(ApiError::local("invalid-input"));
    }
    SavedImages::of(app, COVERS_DIR).ok_or_else(|| ApiError::local("not-saved"))
}

pub fn put_cover(covers: &SavedImages, id: Uuid, cover: Option<&str>) -> io::Result<()> {
    match cover {
        Some(cover) => covers.save(id, cover),
        None => {
            covers.remove(id);
            Ok(())
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn puts_and_removes_a_cover() {
        let dir = std::env::temp_dir().join(format!("pufferly-{}", Uuid::new_v4()));
        let covers = SavedImages::in_dir(dir.clone());
        put_cover(&covers, Uuid::nil(), Some("data:image/jpeg;base64,AA==")).unwrap();
        assert!(covers.read(Uuid::nil()).is_some());
        put_cover(&covers, Uuid::nil(), None).unwrap();
        assert!(covers.read(Uuid::nil()).is_none());
        std::fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn accepts_only_a_small_jpeg_as_a_cover() {
        let cover = |content: &[u8]| format!("{COVER_KIND}{}", BASE64_STANDARD.encode(content));
        assert!(is_cover(&cover(&[0xFF, 0xD8, 0xFF, 0xE0])));
        assert!(!is_cover(&cover(b"<svg></svg>")));
        assert!(!is_cover("data:image/png;base64,/9j/4A=="));
        assert!(!is_cover(&cover(&[&JPEG_START[..], &vec![0; LARGEST_COVER]].concat())));
    }
}