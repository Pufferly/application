mod folder;
mod install;
mod package;
pub mod product;
mod uninstall;
mod work;

use crate::application::ui::window::navigation;
use semver::Version;
use serde::Serialize;
use std::fs;
use std::path::PathBuf;
use std::process::Command;
use tauri::webview::{Color, PageLoadEvent, PageLoadPayload};
use tauri::{AppHandle, Context, Manager, State, WebviewUrl, WebviewWindow, WebviewWindowBuilder, WindowEvent};
use uninstall::Target;
use uuid::Uuid;
use work::Busy;

const WINDOW: &str = "setup";
const PAGE: &str = "setup_window/index.html";
const BACKGROUND: Color = Color(17, 17, 17, 255);
const INSTALL_SIZE: (f64, f64) = (720.0, 460.0);
const UNINSTALL_SIZE: (f64, f64) = (480.0, 392.0);

#[derive(Clone, Copy, PartialEq, Serialize)]
#[serde(rename_all = "lowercase")]
enum Task {
    Install,
    Uninstall
}

#[derive(Serialize)]
struct FoundVersion {
    version: String,
    order: i8
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Setup {
    task: Task,
    version: String,
    folder: PathBuf,
    data_folder: PathBuf,
    size: u64,
    found: Option<FoundVersion>
}

fn found(version: &Version, own: &Version) -> FoundVersion {
    FoundVersion { version: version.to_string(), order: version.cmp(own) as i8 }
}

#[tauri::command]
fn get_setup(app: AppHandle, task: State<Task>, target: State<Target>) -> Setup {
    let own = &app.package_info().version;
    let installed = product::installed(app.config());
    Setup {
        task: *task,
        version: own.to_string(),
        folder: target.0.clone(),
        data_folder: app.path().app_data_dir().unwrap_or_default(),
        size: package::launcher_size(),
        found: installed.and_then(|installed| installed.version).map(|version| found(&version, own))
    }
}

#[tauri::command]
fn close_setup(app: AppHandle) {
    app.exit(0);
}

fn show(window: &WebviewWindow, payload: &PageLoadPayload) {
    if payload.event() == PageLoadEvent::Finished {
        let _ = window.show();
        let _ = window.set_focus();
    }
}

fn open(app: &AppHandle, task: Task) -> tauri::Result<()> {
    let (width, height) = if task == Task::Install { INSTALL_SIZE } else { UNINSTALL_SIZE };
    let views = std::env::temp_dir().join(format!("{}-setup-view", product::binary(app.config())));
    let _ = fs::remove_dir_all(&views);
    let window = WebviewWindowBuilder::new(app, WINDOW, WebviewUrl::App(PAGE.into()))
        .title(product::name(app.config()))
        .inner_size(width, height)
        .resizable(false)
        .maximizable(false)
        .decorations(false)
        .center()
        .visible(false)
        .background_color(BACKGROUND)
        .data_directory(views.join(Uuid::new_v4().to_string()))
        .on_page_load(|window, payload| show(&window, &payload))
        .build()?;
    let handle = app.clone();
    window.on_window_event(move |event| {
        if let WindowEvent::CloseRequested { api, .. } = event
            && handle.state::<Busy>().is_on()
        {
            api.prevent_close();
        }
    });
    Ok(())
}

fn run(context: Context, task: Task, target: Option<PathBuf>) {
    let _ = tauri::Builder::default()
        .plugin(navigation::guard())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .manage(Busy::default())
        .manage(task)
        .invoke_handler(tauri::generate_handler![
            get_setup,
            close_setup,
            folder::check_setup_folder,
            folder::choose_setup_folder,
            install::install_launcher,
            install::open_installed,
            uninstall::get_data_size,
            uninstall::is_launcher_open,
            uninstall::open_data_folder,
            uninstall::uninstall_launcher,
            crate::commands::language::get_language
        ])
        .setup(move |app| {
            let installed = || product::installed(app.config()).map(|installed| installed.folder);
            let folder = target.or_else(installed).unwrap_or_else(|| folder::usual(app.handle()));
            app.manage(Target(folder));
            open(app.handle(), task)?;
            Ok(())
        })
        .run(context);
}

fn install_plainly() {
    let package = std::env::temp_dir().join(format!("pufferly-package-{}.exe", Uuid::new_v4()));
    if package::unpack(&package).is_ok() {
        let _ = Command::new(package).spawn();
    }
}

fn start_uninstall(context: Context, target: Option<PathBuf>) {
    match target {
        Some(folder) => run(context, Task::Uninstall, Some(folder)),
        None => {
            let folder = std::env::current_exe().ok().and_then(|launcher| launcher.parent().map(PathBuf::from));
            if tauri::webview_version().is_err() || uninstall::move_aside(context.config()).is_none() {
                uninstall::run_plain(&folder.unwrap_or_default());
            }
        }
    }
}

pub fn start(mut context: Context) -> Option<Context> {
    let removal = uninstall::asked();
    if removal.is_none() && !package::is_inside() {
        return Some(context);
    }
    context.config_mut().app.windows.clear();
    match removal {
        Some(target) => start_uninstall(context, target),
        None if tauri::webview_version().is_err() => install_plainly(),
        None => run(context, Task::Install, None)
    }
    None
}

#[cfg(test)]
mod tests {
    use super::found;
    use semver::Version;

    #[test]
    fn compares_with_the_installed_version() {
        let version = |text: &str| Version::parse(text).unwrap();
        let order = |installed: &str| found(&version(installed), &version("1.0.0")).order;
        assert_eq!([order("1.0.0-alpha.1"), order("1.0.0"), order("1.1.0")], [-1, 0, 1]);
    }
}