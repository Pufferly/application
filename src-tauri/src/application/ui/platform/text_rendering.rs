pub fn use_grayscale_antialiasing() {
    #[cfg(target_os = "linux")]
    if let Some(settings) = gtk::Settings::default() {
        use gtk::prelude::GtkSettingsExt;
        settings.set_gtk_xft_rgba(Some("none"));
    }
}