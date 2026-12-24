use super::tray;
#[cfg(windows)]
use super::window::icon;
use crate::application::storage::holidays::{SavedHolidays, SavedIcon};
use std::path::PathBuf;
use std::sync::{Mutex, PoisonError};
use std::time::{SystemTime, UNIX_EPOCH};
use tauri::image::Image;
use tauri::{AppHandle, Manager, WebviewWindow};

const PNG_START: &[u8] = b"\x89PNG\r\n\x1a\n";
const HEADER_SIZE: u32 = 22;

#[derive(Default)]
pub struct HolidayIcon(Mutex<Option<PathBuf>>);

fn now() -> u64 {
    SystemTime::now().duration_since(UNIX_EPOCH).map_or(0, |passed| passed.as_millis() as u64)
}

fn side(png: &[u8], from: usize) -> u8 {
    let size = png.get(from..from + 4).and_then(|bytes| bytes.try_into().ok()).map_or(0, u32::from_be_bytes);
    u8::try_from(size).unwrap_or(0)
}

fn as_icon_file(content: Vec<u8>) -> Vec<u8> {
    if !content.starts_with(PNG_START) {
        return content;
    }
    let mut file = vec![0, 0, 1, 0, 1, 0, side(&content, 16), side(&content, 20), 0, 0, 1, 0, 32, 0];
    file.extend((content.len() as u32).to_le_bytes());
    file.extend(HEADER_SIZE.to_le_bytes());
    file.extend(content);
    file
}

fn current(app: &AppHandle) -> Option<PathBuf> {
    app.state::<HolidayIcon>().0.lock().unwrap_or_else(PoisonError::into_inner).clone()
}

fn choose(app: &AppHandle, path: Option<PathBuf>) {
    *app.state::<HolidayIcon>().0.lock().unwrap_or_else(PoisonError::into_inner) = path;
}

pub fn image(app: &AppHandle) -> Option<Image<'static>> {
    current(app).and_then(|path| Image::from_path(path).ok()).or_else(|| app.default_window_icon().cloned().map(Image::to_owned))
}

pub fn apply(window: &WebviewWindow) {
    #[cfg(windows)]
    icon::sharpen(window, current(window.app_handle()).as_deref());
    #[cfg(target_os = "linux")]
    if let Some(image) = image(window.app_handle()) {
        let _ = window.set_icon(image);
    }
    #[cfg(target_os = "macos")]
    let _ = window;
}

pub fn restore(app: &AppHandle) {
    let path = SavedHolidays::of(app).filter(|saved| saved.icon().is_some_and(|icon| icon.until > now())).map(|saved| saved.icon_path());
    choose(app, path.filter(|path| path.exists()));
}

pub fn is_shown(app: &AppHandle, icon: Option<&SavedIcon>) -> bool {
    match icon {
        Some(icon) => current(app).is_some() && SavedHolidays::of(app).and_then(|saved| saved.icon()).as_ref() == Some(icon),
        None => current(app).is_none()
    }
}

pub fn change(app: &AppHandle, icon: Option<(SavedIcon, Vec<u8>)>) {
    let Some(saved) = SavedHolidays::of(app) else { return };
    let path = icon.and_then(|(icon, content)| saved.save_icon(&icon, &as_icon_file(content)).then(|| saved.icon_path()));
    if path.is_none() {
        saved.forget_icon();
    }
    choose(app, path);
    app.webview_windows().values().for_each(apply);
    tray::set_icon(app, image(app));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn puts_a_png_into_an_icon_file() {
        let png = include_bytes!("../../../icons/32x32.png").to_vec();
        let file = as_icon_file(png.clone());
        assert_eq!((file[6], file[7]), (32, 32));
        let image = Image::from_bytes(&file).unwrap();
        assert_eq!((image.width(), image.height()), (32, 32));
        assert_eq!(as_icon_file(file.clone()), file);
    }
}