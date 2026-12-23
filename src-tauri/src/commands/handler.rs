macro_rules! handler {
    () => {
        tauri::generate_handler![
            crate::application::ui::window::menu::show_window_menu,
            crate::application::ui::bootstrap_window::get_bootstrap_state,
            crate::application::ui::bootstrap_window::retry_bootstrap,
            crate::application::ui::bootstrap_window::open_offline
        ]
    };
}

pub(crate) use handler;