use crate::setup::product;
use std::ffi::OsString;
use std::fs;
use std::os::windows::ffi::OsStringExt;
use std::path::{Path, PathBuf};
use tauri::AppHandle;
use windows::Win32::System::Com::{
    CLSCTX_INPROC_SERVER, COINIT_APARTMENTTHREADED, CoCreateInstance, CoInitializeEx, IPersistFile, STGM_READWRITE
};
use windows::Win32::UI::Shell::{IShellLinkW, SHCNE_UPDATEITEM, SHCNF_PATHW, SHChangeNotify, ShellLink};
use windows::core::{HSTRING, Interface, Result};

const LONGEST_PATH: usize = 1024;

fn path_from(text: &[u16]) -> PathBuf {
    let length = text.iter().position(|unit| *unit == 0).unwrap_or(text.len());
    OsString::from_wide(&text[..length]).into()
}

fn is_same(first: &Path, second: &Path) -> bool {
    matches!((fs::canonicalize(first), fs::canonicalize(second)), (Ok(first), Ok(second)) if first == second)
}

fn set_icon(shortcut: &Path, program: &Path, icon: Option<&Path>) -> Result<()> {
    let name = HSTRING::from(shortcut.as_os_str());
    let icon = icon.unwrap_or(Path::new(""));
    let mut text = [0; LONGEST_PATH];
    unsafe {
        let _ = CoInitializeEx(None, COINIT_APARTMENTTHREADED);
        let link: IShellLinkW = CoCreateInstance(&ShellLink, None, CLSCTX_INPROC_SERVER)?;
        let file: IPersistFile = link.cast()?;
        file.Load(&name, STGM_READWRITE)?;
        link.GetPath(&mut text, std::ptr::null_mut(), 0)?;
        if !is_same(&path_from(&text), program) {
            return Ok(());
        }
        link.GetIconLocation(&mut text, &mut 0)?;
        if path_from(&text) == icon {
            return Ok(());
        }
        link.SetIconLocation(&HSTRING::from(icon.as_os_str()), 0)?;
        file.Save(&name, true)?;
        SHChangeNotify(SHCNE_UPDATEITEM, SHCNF_PATHW, Some(name.as_ptr().cast()), None);
    }
    Ok(())
}

pub fn show_icon(app: &AppHandle, icon: Option<&Path>) {
    let Ok(program) = std::env::current_exe() else { return };
    for shortcut in product::taskbar_shortcuts(app).into_iter().flatten().filter(|path| path.is_file()) {
        let _ = set_icon(&shortcut, &program, icon);
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use uuid::Uuid;

    fn create(shortcut: &Path, program: &Path) {
        unsafe {
            let _ = CoInitializeEx(None, COINIT_APARTMENTTHREADED);
            let link: IShellLinkW = CoCreateInstance(&ShellLink, None, CLSCTX_INPROC_SERVER).unwrap();
            link.SetPath(&HSTRING::from(program.as_os_str())).unwrap();
            link.cast::<IPersistFile>().unwrap().Save(&HSTRING::from(shortcut.as_os_str()), true).unwrap();
        }
    }

    fn icon_of(shortcut: &Path) -> PathBuf {
        let mut text = [0; LONGEST_PATH];
        unsafe {
            let link: IShellLinkW = CoCreateInstance(&ShellLink, None, CLSCTX_INPROC_SERVER).unwrap();
            link.cast::<IPersistFile>().unwrap().Load(&HSTRING::from(shortcut.as_os_str()), STGM_READWRITE).unwrap();
            link.GetIconLocation(&mut text, &mut 0).unwrap();
        }
        path_from(&text)
    }

    #[test]
    fn changes_only_the_shortcut_of_this_program() {
        let dir = std::env::temp_dir().join(format!("pufferly-{}", Uuid::new_v4()));
        fs::create_dir(&dir).unwrap();
        let [shortcut, program, other, icon] = ["a.lnk", "a.exe", "b.exe", "a.ico"].map(|name| dir.join(name));
        for path in [&program, &other, &icon] {
            fs::write(path, "").unwrap();
        }
        create(&shortcut, &program);
        set_icon(&shortcut, &other, Some(&icon)).unwrap();
        assert_eq!(icon_of(&shortcut), PathBuf::new());
        set_icon(&shortcut, &program, Some(&icon)).unwrap();
        assert_eq!(icon_of(&shortcut), icon);
        set_icon(&shortcut, &program, None).unwrap();
        assert_eq!(icon_of(&shortcut), PathBuf::new());
        fs::remove_dir_all(dir).unwrap();
    }
}