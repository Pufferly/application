#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod window;

use tauri::webview::PageLoadEvent;

fn main() {
    tauri::Builder::default()
        .setup(|app| {
            window::fit(app.handle());
            Ok(())
        })
        .on_page_load(|webview, payload| {
            if payload.event() == PageLoadEvent::Finished {
                window::show(webview.window());
            }
        })
        .run(tauri::generate_context!())
        .expect("the launcher window could not start");
}