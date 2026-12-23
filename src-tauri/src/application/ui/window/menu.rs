use tauri::WebviewWindow;

#[cfg(target_os = "linux")]
mod linux {
    use gtk::gdk::Event;
    use gtk::glib::Propagation;
    use gtk::prelude::*;
    use std::cell::RefCell;
    use tauri::WebviewWindow;

    const RIGHT_BUTTON: u32 = 3;

    thread_local! {
        static LAST_RIGHT_CLICK: RefCell<Option<Event>> = const { RefCell::new(None) };
    }

    pub fn track(window: &WebviewWindow) {
        let _ = window.with_webview(|webview| {
            webview.inner().connect_button_press_event(|_, event| {
                if event.button() == RIGHT_BUTTON {
                    LAST_RIGHT_CLICK.with(|last| *last.borrow_mut() = Some((**event).clone()));
                }
                Propagation::Proceed
            });
        });
    }

    pub fn show(window: &WebviewWindow) {
        let target = window.clone();
        let _ = window.run_on_main_thread(move || {
            let Some(mut event) = LAST_RIGHT_CLICK.with(|last| last.borrow_mut().take()) else { return };
            let Some(window) = target.gtk_window().ok().and_then(|window| window.window()) else { return };
            window.show_window_menu(&mut event);
        });
    }
}

pub fn track(window: &WebviewWindow) {
    #[cfg(target_os = "linux")]
    linux::track(window);
    #[cfg(not(target_os = "linux"))]
    let _ = window;
}

#[tauri::command]
pub async fn show_window_menu(window: WebviewWindow) {
    #[cfg(target_os = "linux")]
    linux::show(&window);
    #[cfg(not(target_os = "linux"))]
    let _ = window;
}