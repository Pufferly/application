use tauri::AppHandle;

#[derive(Clone, Copy)]
pub enum Secret {
    Account,
    Microsoft
}

impl Secret {
    fn name(self) -> &'static str {
        match self {
            Self::Account => "account",
            Self::Microsoft => "microsoft"
        }
    }
}

#[cfg(not(target_os = "linux"))]
mod system {
    use keyring::Entry;
    use std::time::Duration;
    use tauri::AppHandle;
    use tauri::async_runtime::spawn_blocking;
    use tokio::time::timeout;

    const LIMIT: Duration = Duration::from_secs(3);

    async fn with_entry<T: Send + 'static>(
        app: &AppHandle,
        name: &'static str,
        action: impl FnOnce(Entry) -> keyring::Result<T> + Send + 'static
    ) -> Option<T> {
        let service = app.config().identifier.clone();
        let work = spawn_blocking(move || Entry::new(&service, name).and_then(action).ok());
        timeout(LIMIT, work).await.ok()?.ok()?
    }

    pub async fn read(app: &AppHandle, name: &'static str) -> Option<String> {
        with_entry(app, name, |entry| entry.get_password()).await
    }

    pub async fn save(app: &AppHandle, name: &'static str, token: String) {
        with_entry(app, name, move |entry| entry.set_password(&token)).await;
    }

    pub async fn remove(app: &AppHandle, name: &'static str) {
        with_entry(app, name, |entry| entry.delete_credential()).await;
    }
}

#[cfg(target_os = "linux")]
mod system {
    use std::fs::{self, OpenOptions};
    use std::io::{self, Write};
    use std::os::unix::fs::OpenOptionsExt;
    use std::path::{Path, PathBuf};
    use tauri::{AppHandle, Manager};

    const ONLY_OWNER: u32 = 0o600;

    fn path(app: &AppHandle, name: &str) -> Option<PathBuf> {
        app.path().app_data_dir().ok().map(|dir| dir.join(format!("{name}-token")))
    }

    fn write(path: &Path, token: &str) -> io::Result<()> {
        if let Some(dir) = path.parent() {
            fs::create_dir_all(dir)?;
        }
        let _ = fs::remove_file(path);
        OpenOptions::new().write(true).create_new(true).mode(ONLY_OWNER).open(path)?.write_all(token.as_bytes())
    }

    pub async fn read(app: &AppHandle, name: &'static str) -> Option<String> {
        fs::read_to_string(path(app, name)?).ok().filter(|token| !token.is_empty())
    }

    pub async fn save(app: &AppHandle, name: &'static str, token: String) {
        if let Some(path) = path(app, name) {
            let _ = write(&path, &token);
        }
    }

    pub async fn remove(app: &AppHandle, name: &'static str) {
        if let Some(path) = path(app, name) {
            let _ = fs::remove_file(path);
        }
    }

    #[cfg(test)]
    mod tests {
        use super::*;
        use std::os::unix::fs::PermissionsExt;

        #[test]
        fn only_the_owner_can_read_the_file() {
            let dir = std::env::temp_dir().join(format!("pufferly-{}", uuid::Uuid::new_v4()));
            let path = dir.join("account-token");
            fs::create_dir_all(&dir).unwrap();
            fs::write(&path, "old").unwrap();
            write(&path, "new").unwrap();
            assert_eq!(fs::read_to_string(&path).unwrap(), "new");
            assert_eq!(fs::metadata(&path).unwrap().permissions().mode() & 0o777, ONLY_OWNER);
            fs::remove_dir_all(dir).unwrap();
        }
    }
}

pub async fn read(app: &AppHandle, secret: Secret) -> Option<String> {
    system::read(app, secret.name()).await
}

pub async fn save(app: &AppHandle, secret: Secret, token: String) {
    system::save(app, secret.name(), token).await;
}

pub async fn remove(app: &AppHandle, secret: Secret) {
    system::remove(app, secret.name()).await;
}