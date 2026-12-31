mod application;
mod backend;
mod catalog;
mod commands;
mod game;
mod instances;
mod microsoft;
mod minecraft;
#[cfg(windows)]
mod setup;
mod system;

use application::discord;
use application::ui::window::navigation;
use application::ui::window::restore::Restore;
use application::ui::{bootstrap_window, holiday_icon, platform, tray, windows};
use backend::account::Account;
use backend::content::news_reads::NewsReads;
use backend::live::Live;
use catalog::install::{self, PackInstalls};
use game::activities::Activities;
use microsoft::session::Sessions;
use microsoft::sign_in::Microsoft;
use tauri::Manager;
use tauri::webview::PageLoadEvent;

pub fn run() {
    let context = tauri::generate_context!();
    #[cfg(windows)]
    let Some(context) = setup::start(context) else { return };
    platform::display_backend::prefer_wayland();
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _, _| windows::focus_current(app)))
        .plugin(navigation::guard())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .manage(bootstrap_window::Bootstrap::default())
        .manage(holiday_icon::HolidayIcon::default())
        .manage(Restore::default())
        .manage(Live::default())
        .manage(Account::default())
        .manage(Microsoft::default())
        .manage(Sessions::default())
        .manage(NewsReads::default())
        .manage(Activities::default())
        .manage(PackInstalls::default())
        .invoke_handler(commands::handler::handler!())
        .setup(|app| {
            platform::text_rendering::use_grayscale_antialiasing();
            holiday_icon::restore(app.handle());
            tray::create(app.handle())?;
            windows::prepare(app.handle());
            discord::start(app.handle());
            install::clean(app.handle());
            bootstrap_window::start(app.handle());
            Ok(())
        })
        .on_page_load(|webview, payload| {
            if webview.label() == windows::BOOTSTRAP && payload.event() == PageLoadEvent::Finished {
                windows::show(webview.app_handle(), windows::BOOTSTRAP);
            }
        })
        .build(context)
        .expect("the launcher could not start")
        .run(|_app, _event| {
            #[cfg(target_os = "macos")]
            if let tauri::RunEvent::Reopen { has_visible_windows: false, .. } = _event {
                windows::focus_current(_app);
            }
        });
}