use super::closing::ask_to_close;
use crate::game::activities::{self, Activity};
use crate::game::failure::Failure;
use std::fs::{self, File};
use std::io::Read;
use std::path::{Path, PathBuf};
use std::process::Stdio;
use std::time::Duration;
use tauri::AppHandle;
use tokio::process::Command;
use tokio::sync::Notify;
use tokio::time::{Instant, sleep};
use uuid::Uuid;

pub const LOG_FILE: &str = "pufferly-launch.log";
const GAME_LOG_FILE: &str = "latest.log";
const WINDOW_MARKS: [&str; 2] = ["Backend library: LWJGL", "LWJGL Version:"];
const OLD_CLOSE_MARK: &str = "Someone is closing me!";
const LOOK_STEP: Duration = Duration::from_millis(300);
const LONGEST_START: Duration = Duration::from_secs(45);
const LONGEST_STOP: Duration = Duration::from_secs(30);
#[cfg(windows)]
const NO_CONSOLE: u32 = 0x0800_0000;
const LOOKED_THROUGH: u64 = 1024 * 1024;
pub const FOREIGN_SETTINGS: [&str; 4] = ["JAVA_TOOL_OPTIONS", "_JAVA_OPTIONS", "JDK_JAVA_OPTIONS", "CLASSPATH"];

pub fn hide_console(command: &mut Command) {
    #[cfg(windows)]
    command.creation_flags(NO_CONSOLE);
    #[cfg(not(windows))]
    let _ = command;
}

pub fn logs_of(instance: &Path) -> PathBuf {
    instance.join("logs")
}

pub fn hide_in_logs(instance: &Path, secret: &str) {
    for name in [LOG_FILE, GAME_LOG_FILE] {
        let log = logs_of(instance).join(name);
        let Ok(content) = fs::read(&log) else { continue };
        if content.windows(secret.len()).any(|part| part == secret.as_bytes()) {
            let _ = fs::write(&log, String::from_utf8_lossy(&content).replace(secret, "***"));
        }
    }
}

fn is_window_open(log: &Path) -> bool {
    let mut content = Vec::new();
    let read = File::open(log).and_then(|file| file.take(LOOKED_THROUGH).read_to_end(&mut content));
    let text = String::from_utf8_lossy(&content);
    read.is_ok() && WINDOW_MARKS.iter().any(|mark| text.contains(mark))
}

async fn window_opens(log: &Path) {
    let started = Instant::now();
    while !is_window_open(log) && started.elapsed() < LONGEST_START {
        sleep(LOOK_STEP).await;
    }
}

fn was_closed_by_player(log: &Path) -> bool {
    fs::read(log).is_ok_and(|content| String::from_utf8_lossy(&content).contains(OLD_CLOSE_MARK))
}

pub async fn run(app: &AppHandle, id: Uuid, java: &Path, arguments: &[String], instance: &Path, stop: &Notify, on_open: impl Fn()) -> Result<(), Failure> {
    let logs = logs_of(instance);
    fs::create_dir_all(&logs)?;
    let log = logs.join(LOG_FILE);
    let output = File::create(&log)?;
    let mut command = Command::new(java);
    hide_console(&mut command);
    command.args(arguments).current_dir(instance).stdin(Stdio::null()).stderr(output.try_clone()?).stdout(output);
    for name in FOREIGN_SETTINGS {
        command.env_remove(name);
    }
    let mut game = command.spawn().map_err(|_| Failure::NotStarted)?;
    let window = window_opens(&log);
    let patience = sleep(LONGEST_STOP);
    tokio::pin!(window, patience);
    let (mut is_open, mut is_stopping, mut is_killed) = (false, false, false);
    loop {
        tokio::select! {
            ended = game.wait() => {
                let is_fine = is_stopping || ended.is_ok_and(|status| status.success()) || was_closed_by_player(&log);
                return if is_fine { Ok(()) } else { Err(Failure::Crashed) };
            }
            () = &mut window, if !is_open && !is_stopping => {
                is_open = true;
                activities::change(app, id, Activity::Running);
                on_open();
            }
            () = stop.notified(), if !is_stopping => {
                is_stopping = true;
                activities::change(app, id, Activity::Stopping);
                match game.id().filter(|_| is_open) {
                    Some(process) => {
                        ask_to_close(process);
                        patience.as_mut().reset(Instant::now() + LONGEST_STOP);
                    }
                    None => {
                        let _ = game.start_kill();
                        is_killed = true;
                    }
                }
            }
            () = &mut patience, if is_stopping && !is_killed => {
                let _ = game.start_kill();
                is_killed = true;
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn an_old_version_closed_by_the_player_is_not_a_crash() {
        let log = std::env::temp_dir().join(format!("pufferly-{}", Uuid::new_v4()));
        fs::write(&log, "Exception in thread main").unwrap();
        assert!(!was_closed_by_player(&log));
        fs::write(&log, "[INFO] LWJGL Version: 2.9.0\r\nSomeone is closing me!\r\n").unwrap();
        assert!(was_closed_by_player(&log));
        fs::remove_file(log).unwrap();
    }

    #[test]
    fn the_token_does_not_stay_in_the_logs() {
        let instance = std::env::temp_dir().join(format!("pufferly-{}", Uuid::new_v4()));
        fs::create_dir_all(logs_of(&instance)).unwrap();
        for name in [LOG_FILE, GAME_LOG_FILE] {
            fs::write(logs_of(&instance).join(name), "(Session ID is token:key:1)").unwrap();
        }
        hide_in_logs(&instance, "key");
        for name in [LOG_FILE, GAME_LOG_FILE] {
            assert_eq!(fs::read_to_string(logs_of(&instance).join(name)).unwrap(), "(Session ID is token:***:1)");
        }
        fs::remove_dir_all(instance).unwrap();
    }

    #[test]
    fn sees_the_game_window_in_old_and_new_logs() {
        let log = std::env::temp_dir().join(format!("pufferly-{}", Uuid::new_v4()));
        assert!(!is_window_open(&log));
        fs::write(&log, "Error: Could not create the Java Virtual Machine.").unwrap();
        assert!(!is_window_open(&log));
        for line in ["[Render thread/INFO]: Backend library: LWJGL version 3.4.3", "[Client thread/INFO]: LWJGL Version: 2.9.4"] {
            fs::write(&log, line).unwrap();
            assert!(is_window_open(&log));
        }
        fs::remove_file(log).unwrap();
    }
}