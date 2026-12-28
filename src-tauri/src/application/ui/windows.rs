use super::holiday_icon;
use super::window::placement::{Area, placed_in};
use super::window::{fixed_size, menu, restore, visibility};
use crate::application::discord;
use crate::backend::live::Live;
use std::sync::atomic::{AtomicBool, Ordering};
use tauri::{AppHandle, LogicalPosition, LogicalSize, Manager, WebviewWindow, WindowEvent};

pub const BOOTSTRAP: &str = "bootstrap";
pub const MAIN: &str = "main";

static IS_ASIDE: AtomicBool = AtomicBool::new(false);

fn fit(window: &WebviewWindow) {
    let Ok(Some(monitor)) = window.primary_monitor() else { return };
    let scale = monitor.scale_factor();
    let work_area = monitor.work_area();
    let size = work_area.size.to_logical::<f64>(scale);
    let position = work_area.position.to_logical::<f64>(scale);
    let area = placed_in(&Area { x: position.x, y: position.y, width: size.width, height: size.height });
    let _ = window.set_size(LogicalSize::new(area.width, area.height));
    let _ = window.set_position(LogicalPosition::new(area.x, area.y));
}

fn hide_on_close(window: &WebviewWindow) {
    let target = window.clone();
    window.on_window_event(move |event| {
        if let WindowEvent::CloseRequested { api, .. } = event {
            api.prevent_close();
            hide(&target);
        }
    });
}

fn prepare_main(window: &WebviewWindow) {
    fit(window);
    restore::track(window);
    let target = window.clone();
    window.on_window_event(move |event| match event {
        WindowEvent::Focused(is_focused) => {
            visibility::sync(&target);
            if *is_focused {
                target.state::<Live>().wake();
            }
        }
        WindowEvent::Resized(_) => {
            if target.get_webview_window(BOOTSTRAP).is_none() {
                visibility::sync(&target);
            }
            restore::track(&target);
        }
        _ => {}
    });
}

pub fn prepare(app: &AppHandle) {
    for window in app.webview_windows().values() {
        menu::track(window);
        hide_on_close(window);
        match window.label() {
            BOOTSTRAP => fixed_size::keep(window),
            MAIN => prepare_main(window),
            _ => {}
        }
    }
}

fn hide(window: &WebviewWindow) {
    let _ = window.hide();
    visibility::sync(window);
    discord::refresh(window.app_handle());
}

fn focus(window: &WebviewWindow) {
    let _ = window.show();
    let _ = window.unminimize();
    let _ = window.set_focus();
    visibility::sync(window);
    discord::refresh(window.app_handle());
}

pub fn is_any_open(app: &AppHandle) -> bool {
    app.webview_windows().values().any(|window| window.is_visible().unwrap_or(false))
}

pub fn show(app: &AppHandle, label: &str) {
    let Some(window) = app.get_webview_window(label) else { return };
    holiday_icon::apply(&window);
    focus(&window);
}

fn current(app: &AppHandle) -> Option<WebviewWindow> {
    app.get_webview_window(BOOTSTRAP).or_else(|| app.get_webview_window(MAIN))
}

pub fn focus_current(app: &AppHandle) {
    if let Some(window) = current(app) {
        focus(&window);
    }
}

pub fn step_aside(app: &AppHandle, is_hidden: bool) {
    let Some(window) = app.get_webview_window(MAIN) else { return };
    if is_hidden {
        hide(&window);
    } else {
        let _ = window.minimize();
        visibility::sync(&window);
    }
    IS_ASIDE.store(true, Ordering::Relaxed);
}

pub fn come_back(app: &AppHandle) {
    if IS_ASIDE.swap(false, Ordering::Relaxed) {
        focus_current(app);
    }
}

pub fn toggle_current(app: &AppHandle) {
    let Some(window) = current(app) else { return };
    if window.is_visible().unwrap_or(false) && !window.is_minimized().unwrap_or(false) {
        hide(&window);
    } else {
        focus(&window);
    }
}