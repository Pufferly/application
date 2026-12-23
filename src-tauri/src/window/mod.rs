#[cfg(windows)]
mod icon;
mod placement;

use placement::{Area, placed_in};
use tauri::{AppHandle, LogicalPosition, LogicalSize, Manager, Window};

const MAIN: &str = "main";

pub fn fit(app: &AppHandle) {
    let Some(window) = app.get_webview_window(MAIN) else { return };
    let Ok(Some(monitor)) = window.primary_monitor() else { return };
    let scale = monitor.scale_factor();
    let work_area = monitor.work_area();
    let size = work_area.size.to_logical::<f64>(scale);
    let position = work_area.position.to_logical::<f64>(scale);
    let area = placed_in(&Area { x: position.x, y: position.y, width: size.width, height: size.height });
    let _ = window.set_size(LogicalSize::new(area.width, area.height));
    let _ = window.set_position(LogicalPosition::new(area.x, area.y));
}

pub fn show(window: Window) {
    #[cfg(windows)]
    icon::sharpen(&window);
    let _ = window.show();
    let _ = window.set_focus();
}