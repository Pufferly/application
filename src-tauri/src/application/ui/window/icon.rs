use tauri::WebviewWindow;
use windows::Win32::Foundation::{HINSTANCE, HWND, LPARAM, WPARAM};
use windows::Win32::System::LibraryLoader::GetModuleHandleW;
use windows::Win32::UI::Controls::LoadIconWithScaleDown;
use windows::Win32::UI::HiDpi::{GetDpiForWindow, GetSystemMetricsForDpi};
use windows::Win32::UI::WindowsAndMessaging::{
    ICON_BIG, ICON_SMALL, IDI_APPLICATION, SM_CXICON, SM_CXSMICON, SYSTEM_METRICS_INDEX, SendMessageW, WM_SETICON
};

fn set(window: HWND, program: HINSTANCE, kind: u32, metric: SYSTEM_METRICS_INDEX) {
    unsafe {
        let size = GetSystemMetricsForDpi(metric, GetDpiForWindow(window));
        if let Ok(icon) = LoadIconWithScaleDown(Some(program), IDI_APPLICATION, size, size) {
            SendMessageW(window, WM_SETICON, Some(WPARAM(kind as usize)), Some(LPARAM(icon.0 as isize)));
        }
    }
}

pub fn sharpen(window: &WebviewWindow) {
    let Ok(handle) = window.hwnd() else { return };
    let Ok(program) = (unsafe { GetModuleHandleW(None) }) else { return };
    set(handle, program.into(), ICON_BIG, SM_CXICON);
    set(handle, program.into(), ICON_SMALL, SM_CXSMICON);
}