use crate::application::discord;
use crate::application::storage::launcher::language::{self, Language};
use crate::application::ui::tray;
use tauri::AppHandle;

#[tauri::command]
pub fn get_language(app: AppHandle) -> Language {
    language::current(&app)
}

#[tauri::command]
pub fn set_language(app: AppHandle, language: Language) {
    language::save(&app, language);
    tray::set_language(&app, language);
    discord::refresh(&app);
}