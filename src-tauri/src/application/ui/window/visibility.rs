use tauri::WebviewWindow;

pub fn sync(window: &WebviewWindow) {
    #[cfg(windows)]
    {
        let is_visible = window.is_visible().unwrap_or(true) && !window.is_minimized().unwrap_or(false);
        let _ = window.with_webview(move |webview| unsafe {
            let _ = webview.controller().SetIsVisible(is_visible);
        });
    }
    #[cfg(not(windows))]
    let _ = window;
}