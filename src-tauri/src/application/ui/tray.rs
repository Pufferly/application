use super::windows::{focus_current, toggle_current};
use tauri::menu::{Menu, MenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Result};

const OPEN: &str = "open";
const QUIT: &str = "quit";

fn texts(locale: &str) -> (&'static str, &'static str) {
    match locale.get(..2) {
        Some("ru") => ("Открыть приложение", "Выйти"),
        Some("uk") => ("Відкрити застосунок", "Вийти"),
        _ => ("Open app", "Quit")
    }
}

pub fn create(app: &AppHandle) -> Result<()> {
    let (open, quit) = texts(&sys_locale::get_locale().unwrap_or_default());
    let menu = Menu::with_items(
        app,
        &[
            &MenuItem::with_id(app, OPEN, open, true, None::<&str>)?,
            &MenuItem::with_id(app, QUIT, quit, true, None::<&str>)?
        ]
    )?;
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
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::texts;

    #[test]
    fn speaks_the_language_of_the_system() {
        assert_eq!(texts("ru-RU").1, "Выйти");
        assert_eq!(texts("uk").1, "Вийти");
        assert_eq!(texts("pl-PL").1, "Quit");
        assert_eq!(texts("").1, "Quit");
    }
}