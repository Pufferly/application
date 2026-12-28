use tauri::AppHandle;
use tauri_plugin_opener::OpenerExt;

const LOCAL_URL: &str = "http://localhost:5190";
const PUBLIC_URL: &str = "https://panel.pufferly.net";

#[tauri::command]
pub fn open_panel(app: AppHandle) {
    let url = if cfg!(debug_assertions) { LOCAL_URL } else { PUBLIC_URL };
    let _ = app.opener().open_url(url, None::<&str>);
}