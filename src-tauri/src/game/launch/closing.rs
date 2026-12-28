#[cfg(windows)]
pub fn ask_to_close(process: u32) {
    use windows::Win32::Foundation::{HWND, LPARAM, WPARAM};
    use windows::Win32::UI::WindowsAndMessaging::{EnumWindows, GetWindowThreadProcessId, IsWindowVisible, PostMessageW, SC_CLOSE, WM_SYSCOMMAND};
    use windows::core::BOOL;

    unsafe extern "system" fn close(window: HWND, process: LPARAM) -> BOOL {
        let mut owner = 0;
        unsafe { GetWindowThreadProcessId(window, Some(&mut owner)) };
        if owner as isize == process.0 && unsafe { IsWindowVisible(window) }.as_bool() {
            let _ = unsafe { PostMessageW(Some(window), WM_SYSCOMMAND, WPARAM(SC_CLOSE as usize), LPARAM(0)) };
        }
        true.into()
    }

    let _ = unsafe { EnumWindows(Some(close), LPARAM(process as isize)) };
}

#[cfg(not(windows))]
pub fn ask_to_close(process: u32) {
    let _ = std::process::Command::new("kill").args(["-TERM", &process.to_string()]).status();
}