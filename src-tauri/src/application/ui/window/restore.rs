use std::sync::{Mutex, PoisonError};
use tauri::{Manager, PhysicalPosition, PhysicalSize, WebviewWindow};

const FILL_TOLERANCE: u32 = 2;

#[derive(Default)]
struct RestoreState {
    was_maximized: bool,
    normal_size: Option<PhysicalSize<u32>>
}

impl RestoreState {
    fn next(
        &mut self,
        size: PhysicalSize<u32>,
        screen: PhysicalSize<u32>,
        is_maximized: bool
    ) -> Option<PhysicalSize<u32>> {
        let fills_screen = size.width + FILL_TOLERANCE >= screen.width && size.height + FILL_TOLERANCE >= screen.height;
        let is_restored = std::mem::replace(&mut self.was_maximized, is_maximized) && !is_maximized;
        if is_maximized {
            return None;
        }
        if !fills_screen {
            self.normal_size = Some(size);
            return None;
        }
        self.normal_size.filter(|_| is_restored)
    }
}

#[derive(Default)]
pub struct Restore(Mutex<RestoreState>);

pub fn track(window: &WebviewWindow) {
    let (Ok(size), Ok(Some(monitor))) = (window.outer_size(), window.current_monitor()) else { return };
    let area = monitor.work_area();
    let is_maximized = window.is_maximized().unwrap_or(false);
    let normal =
        window.state::<Restore>().0.lock().unwrap_or_else(PoisonError::into_inner).next(size, area.size, is_maximized);
    if let Some(normal) = normal {
        let x = area.position.x + (area.size.width.saturating_sub(normal.width) / 2) as i32;
        let y = area.position.y + (area.size.height.saturating_sub(normal.height) / 2) as i32;
        place(window, PhysicalPosition::new(x, y), normal);
    }
}

#[cfg(target_os = "linux")]
fn place(window: &WebviewWindow, position: PhysicalPosition<i32>, size: PhysicalSize<u32>) {
    use gtk::prelude::GtkWindowExt;

    let Ok(gtk_window) = window.gtk_window() else { return };
    let scale = window.scale_factor().unwrap_or(1.0);
    let position = position.to_logical::<i32>(scale);
    let size = size.to_logical::<i32>(scale);
    gtk_window.move_(position.x, position.y);
    gtk_window.resize(size.width, size.height);
}

#[cfg(not(target_os = "linux"))]
fn place(window: &WebviewWindow, position: PhysicalPosition<i32>, size: PhysicalSize<u32>) {
    let _ = window.set_position(position);
    let _ = window.set_size(size);
}

#[cfg(test)]
mod tests {
    use super::*;

    const SCREEN: PhysicalSize<u32> = PhysicalSize::new(1920, 1040);
    const NORMAL: PhysicalSize<u32> = PhysicalSize::new(1200, 700);

    #[test]
    fn returns_the_usual_size_after_a_stuck_maximize() {
        let mut state = RestoreState::default();
        assert_eq!(state.next(NORMAL, SCREEN, false), None);
        assert_eq!(state.next(SCREEN, SCREEN, true), None);
        assert_eq!(state.next(SCREEN, SCREEN, false), Some(NORMAL));
    }

    #[test]
    fn leaves_a_correct_restore_alone() {
        let mut state = RestoreState::default();
        state.next(NORMAL, SCREEN, false);
        state.next(SCREEN, SCREEN, true);
        assert_eq!(state.next(NORMAL, SCREEN, false), None);
    }
}