use tauri::plugin::{Builder, TauriPlugin};
use tauri::{Runtime, Url};

const DEV_PORT: u16 = 5170;

fn is_own(url: &Url) -> bool {
    let host = url.host_str().unwrap_or_default();
    match url.scheme() {
        "tauri" => host == "localhost",
        "http" | "https" => {
            host == "tauri.localhost" || (cfg!(debug_assertions) && host == "localhost" && url.port() == Some(DEV_PORT))
        }
        "about" => url.as_str() == "about:blank",
        _ => false
    }
}

pub fn guard<R: Runtime>() -> TauriPlugin<R> {
    Builder::new("navigation-guard").on_navigation(|_, url| is_own(url)).build()
}

#[cfg(test)]
mod tests {
    use super::is_own;

    fn allows(url: &str) -> bool {
        is_own(&url.parse().unwrap())
    }

    #[test]
    fn stays_inside_the_launcher() {
        assert!(allows("tauri://localhost/main_window/index.html"));
        assert!(allows("http://tauri.localhost/main_window/index.html"));
        assert!(!allows("https://pufferly.net"));
        assert!(!allows("https://tauri.localhost.example.com"));
        assert!(!allows("file:///C:/Windows"));
    }
}