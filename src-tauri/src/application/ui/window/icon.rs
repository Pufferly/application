use std::path::Path;
use tauri::WebviewWindow;
use windows::Win32::Foundation::{HWND, LPARAM, WPARAM};
use windows::Win32::System::LibraryLoader::GetModuleHandleW;
use windows::Win32::UI::Controls::LoadIconWithScaleDown;
use windows::Win32::UI::HiDpi::{GetDpiForWindow, GetSystemMetricsForDpi};
use windows::Win32::UI::WindowsAndMessaging::{
    HICON, ICON_BIG, ICON_SMALL, IDI_APPLICATION, IMAGE_ICON, LR_LOADFROMFILE, LoadImageW, SM_CXICON, SM_CXSMICON, SendMessageW, WM_SETICON
};
use windows::core::{HSTRING, Result};

fn from_file(file: &Path, size: i32) -> Result<HICON> {
    let name = HSTRING::from(file.as_os_str());
    unsafe { LoadImageW(None, &name, IMAGE_ICON, size, size, LR_LOADFROMFILE) }.map(|icon| HICON(icon.0))
}

fn from_program(size: i32) -> Result<HICON> {
    unsafe { LoadIconWithScaleDown(Some(GetModuleHandleW(None)?.into()), IDI_APPLICATION, size, size) }
}

pub fn sharpen(window: &WebviewWindow, file: Option<&Path>) {
    let Ok(handle) = window.hwnd() else { return };
    let handle = HWND(handle.0);
    for (kind, metric) in [(ICON_BIG, SM_CXICON), (ICON_SMALL, SM_CXSMICON)] {
        let size = unsafe { GetSystemMetricsForDpi(metric, GetDpiForWindow(handle)) };
        let icon = file.and_then(|file| from_file(file, size).ok()).or_else(|| from_program(size).ok());
        if let Some(icon) = icon {
            unsafe { SendMessageW(handle, WM_SETICON, Some(WPARAM(kind as usize)), Some(LPARAM(icon.0 as isize))) };
        }
    }
}