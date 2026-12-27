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
            crate::backend::holidays::get_holiday_image,
            crate::backend::holidays::get_holidays,
            crate::backend::holidays::set_holiday_icon,
            crate::backend::links::get_links,
            crate::backend::live::get_live_state,
            crate::backend::news::get_latest_news,
            crate::backend::news::get_news,
            crate::backend::news::get_news_article,
            crate::backend::news::get_news_image,
            crate::backend::news_reads::get_unread_news,
            crate::backend::news_reads::read_news,
            crate::backend::password_reset::start_password_reset,
            crate::backend::password_reset::resend_password_reset,
            crate::backend::password_reset::verify_password_reset,
            crate::backend::password_reset::complete_password_reset,
            crate::backend::password_reset::cancel_password_reset,
            crate::backend::sign_up::is_nickname_taken,
            crate::backend::sign_up::start_sign_up,
            crate::backend::sign_up::resend_sign_up,
            crate::backend::sign_up::verify_sign_up,
            crate::backend::sign_up::cancel_sign_up,
            crate::catalog::modrinth::get_popular_packs,
            crate::commands::language::get_language,
            crate::commands::language::set_language,
            crate::commands::settings::get_settings,
            crate::commands::settings::save_settings,
            crate::microsoft::sign_in::start_microsoft_sign_in,
            crate::microsoft::sign_in::open_microsoft_page,
            crate::microsoft::sign_in::wait_microsoft_sign_in,
            crate::microsoft::sign_in::finish_microsoft_sign_in,
            crate::microsoft::sign_in::sign_up_with_microsoft,
            crate::microsoft::sign_in::cancel_microsoft_sign_in
        ]
    };
}

pub(crate) use handler;