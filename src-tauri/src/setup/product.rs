use semver::Version;
use std::path::{Path, PathBuf};
use tauri::{AppHandle, Config, Manager};
use windows_registry::CURRENT_USER;

const UNINSTALL_KEY: &str = r"Software\Microsoft\Windows\CurrentVersion\Uninstall";
const AUTOSTART_KEY: &str = r"Software\Microsoft\Windows\CurrentVersion\Run";
const START_MENU: &str = r"Microsoft\Windows\Start Menu\Programs";
const TASKBAR: &str = r"Microsoft\Internet Explorer\Quick Launch\User Pinned\TaskBar";

pub const UNINSTALLER: &str = "uninstall.exe";

pub struct Installed {
    pub folder: PathBuf,
    pub version: Option<Version>
}

pub fn name(config: &Config) -> String {
    config.product_name.clone().unwrap_or_else(|| env!("CARGO_PKG_NAME").into())
}

pub fn binary(config: &Config) -> String {
    config.main_binary_name.clone().unwrap_or_else(|| env!("CARGO_PKG_NAME").into())
}

pub fn launcher_in(config: &Config, folder: &Path) -> PathBuf {
    folder.join(format!("{}.exe", binary(config)))
}

pub fn installed(config: &Config) -> Option<Installed> {
    let key = CURRENT_USER.open(format!(r"{UNINSTALL_KEY}\{}", name(config))).ok()?;
    let folder = PathBuf::from(key.get_string("InstallLocation").ok()?.trim_matches('"'));
    let version = key.get_string("DisplayVersion").ok().and_then(|version| Version::parse(&version).ok());
    launcher_in(config, &folder).is_file().then_some(Installed { folder, version })
}

fn shortcut_file(app: &AppHandle) -> String {
    format!("{}.lnk", name(app.config()))
}

fn shortcut_in(app: &AppHandle, folder: &str) -> Option<PathBuf> {
    app.path().data_dir().ok().map(|dir| dir.join(folder).join(shortcut_file(app)))
}

pub fn shortcuts(app: &AppHandle) -> [Option<PathBuf>; 2] {
    let desktop = app.path().desktop_dir().ok().map(|dir| dir.join(shortcut_file(app)));
    [desktop, shortcut_in(app, START_MENU)]
}

pub fn taskbar_shortcuts(app: &AppHandle) -> [Option<PathBuf>; 2] {
    [shortcut_in(app, START_MENU), shortcut_in(app, TASKBAR)]
}

pub fn start_with_system(config: &Config, folder: &Path) -> windows_registry::Result<()> {
    let command = format!("\"{}\"", launcher_in(config, folder).display());
    CURRENT_USER.create(AUTOSTART_KEY)?.set_string(name(config), command)
}