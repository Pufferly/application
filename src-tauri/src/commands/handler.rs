macro_rules! handler {
    () => {
        tauri::generate_handler![
            crate::application::ui::window::menu::show_window_menu,
            crate::application::ui::bootstrap_window::get_bootstrap_state,
            crate::application::ui::bootstrap_window::retry_bootstrap,
            crate::application::ui::bootstrap_window::open_offline,
            crate::backend::account::get_account_state,
            crate::backend::account::sign_in,
            crate::backend::account::sign_out,
            crate::backend::live::get_live_state,
            crate::commands::language::get_language,
            crate::commands::language::set_language
        ]
    };
}

pub(crate) use handler;