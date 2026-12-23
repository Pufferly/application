use tauri::WebviewWindow;

pub fn keep(window: &WebviewWindow) {
    #[cfg(target_os = "linux")]
    {
        use tauri::{LogicalSize, Manager, WindowEvent};

        let Some(size) = window
            .config()
            .app
            .windows
            .iter()
            .find(|config| config.label == window.label())
            .map(|config| LogicalSize::new(config.width, config.height))
        else {
            return;
        };
        let _ = window.set_size(size);
        let target = window.clone();
        window.on_window_event(move |event| {
            let WindowEvent::Resized(current) = event else { return };
            let Ok(scale) = target.scale_factor() else { return };
            if current.to_logical::<f64>(scale) != size {
                let _ = target.set_size(size);
            }
        });
    }
    #[cfg(not(target_os = "linux"))]
    let _ = window;
}