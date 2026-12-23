use super::windows::{focus_current, toggle_current};
use crate::application::storage::language::{self, Language};
use tauri::menu::{Menu, MenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Manager, Result, Wry};

const OPEN: &str = "open";
const QUIT: &str = "quit";

struct TrayItems {
    open: MenuItem<Wry>,
    quit: MenuItem<Wry>
}

fn texts(language: Language) -> (&'static str, &'static str) {
    match language {
        Language::En => ("Open app", "Quit"),
        Language::Ru => ("Открыть приложение", "Выйти"),
        Language::Uk => ("Відкрити застосунок", "Вийти")
    }
}

pub fn create(app: &AppHandle) -> Result<()> {
    let (open, quit) = texts(language::current(app));
    let items = TrayItems {
        open: MenuItem::with_id(app, OPEN, open, true, None::<&str>)?,
        quit: MenuItem::with_id(app, QUIT, quit, true, None::<&str>)?
    };
    let menu = Menu::with_items(app, &[&items.open, &items.quit])?;
    let mut tray = TrayIconBuilder::new()
        .tooltip("Pufferly")
        .menu(&menu)
        .show_menu_on_left_click(false)
        .on_menu_event(|app, event| match event.id.as_ref() {
            OPEN => focus_current(app),
            QUIT => app.exit(0),
            _ => {}
        })
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click { button: MouseButton::Left, button_state: MouseButtonState::Up, .. } = event {
                toggle_current(tray.app_handle());
            }
        });
    if let Some(icon) = app.default_window_icon() {
        tray = tray.icon(icon.clone());
    }
    tray.build(app)?;
    app.manage(items);
    Ok(())
}

pub fn set_language(app: &AppHandle, language: Language) {
    let Some(items) = app.try_state::<TrayItems>() else { return };
    let (open, quit) = texts(language);
    let _ = items.open.set_text(open);
    let _ = items.quit.set_text(quit);
}