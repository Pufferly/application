use super::Forge;
use super::installer::main_class;
use super::profile::Processor;
use crate::game::failure::Failure;
use crate::game::folders::inside;
use crate::game::install::download;
use crate::game::install::loaders::maven::path_of;
use crate::game::launch::{FOREIGN_SETTINGS, SEPARATOR, fill, hide_console};
use crate::minecraft::client::hash_of;
use serde_json::json;
use std::collections::HashMap;
use std::fs::{self, File};
use std::path::{Path, PathBuf};
use std::process::Stdio;
use tokio::process::Command;

const LOG_FILE: &str = "install.log";

struct Workshop<'a> {
    dir: &'a Path,
    libraries: &'a Path,
    values: HashMap<&'a str, String>,
    made: Vec<(PathBuf, String)>
}

fn text(path: &Path) -> String {
    path.to_string_lossy().into_owned()
}

fn between<'a>(value: &'a str, start: &str, end: &str) -> Option<&'a str> {
    value.strip_prefix(start)?.strip_suffix(end)
}

impl Workshop<'_> {
    fn library(&self, name: &str) -> Result<PathBuf, Failure> {
        path_of(name).and_then(|path| inside(self.libraries, &path)).ok_or(Failure::LoaderFailed)
    }

    fn value(&self, source: &str) -> Result<String, Failure> {
        match between(source, "[", "]") {
            Some(name) => self.library(name).map(|path| text(&path)),
            None => Ok(fill(source, "{", &self.values))
        }
    }

    async fn run(&self, processor: &Processor, java: &Path) -> Result<(), Failure> {
        let jar = self.library(&processor.jar)?;
        let mut classpath = vec![text(&jar)];
        for name in &processor.classpath {
            classpath.push(text(&self.library(name)?));
        }
        let arguments = processor.args.iter().map(|argument| self.value(argument)).collect::<Result<Vec<_>, _>>()?;
        let log = File::options().create(true).append(true).open(self.dir.join(LOG_FILE))?;
        let mut command = Command::new(java);
        hide_console(&mut command);
        command.arg("-cp").arg(classpath.join(SEPARATOR)).arg(main_class(&jar)?).args(arguments);
        command.current_dir(self.dir).stdin(Stdio::null()).stderr(log.try_clone()?).stdout(log).kill_on_drop(true);
        for name in FOREIGN_SETTINGS {
            command.env_remove(name);
        }
        let is_done = command.status().await.is_ok_and(|status| status.success());
        if is_done && self.is_right(processor)? { Ok(()) } else { Err(Failure::LoaderFailed) }
    }

    fn is_right(&self, processor: &Processor) -> Result<bool, Failure> {
        for (path, sha1) in &processor.outputs {
            let (path, sha1) = (self.value(path)?, self.value(sha1)?);
            if !fs::read(path).is_ok_and(|content| hash_of(&content) == sha1) {
                return Ok(false);
            }
        }
        Ok(true)
    }
}

fn hand_over(from: &Path, to: &Path) -> Result<u64, Failure> {
    if let Some(dir) = to.parent() {
        fs::create_dir_all(dir)?;
    }
    if fs::rename(from, to).is_err() && !to.is_file() {
        return Err(Failure::NotSaved);
    }
    Ok(fs::metadata(to)?.len())
}

impl Forge {
    fn workshop<'a>(&'a self, dir: &'a Path, minecraft: &str, client: &Path) -> Result<Workshop<'a>, Failure> {
        let values = HashMap::from([
            ("SIDE", "client".into()),
            ("ROOT", text(dir)),
            ("INSTALLER", text(&self.installer.path)),
            ("LIBRARY_DIR", text(&self.libraries)),
            ("MINECRAFT_JAR", text(client)),
            ("MINECRAFT_VERSION", minecraft.into())
        ]);
        let mut workshop = Workshop { dir, libraries: &self.libraries, values, made: Vec::new() };
        for (name, source) in &self.profile.data {
            let source = source.client.as_str();
            let value = if let Some(name) = between(source, "[", "]") {
                let path = path_of(name).ok_or(Failure::LoaderFailed)?;
                if self.profile.libraries.iter().any(|library| library.path() == Some(&path)) {
                    text(&workshop.library(name)?)
                } else {
                    let file = path.rsplit("/").next().and_then(|file| inside(dir, file)).ok_or(Failure::LoaderFailed)?;
                    let value = text(&file);
                    workshop.made.push((file, path));
                    value
                }
            } else if let Some(literal) = between(source, "'", "'") {
                literal.into()
            } else if let Some(content) = source.strip_prefix("/").and_then(|entry| self.installer.read(entry)) {
                let file = source.rsplit("/").next().and_then(|file| inside(dir, file)).ok_or(Failure::LoaderFailed)?;
                download::write(&file, &content, false)?;
                text(&file)
            } else {
                source.into()
            };
            workshop.values.insert(name, value);
        }
        Ok(workshop)
    }

    pub async fn build(&self, dir: &Path, minecraft: &str, client: &Path, java: &Path) -> Result<(), Failure> {
        if dir.exists() {
            fs::remove_dir_all(dir)?;
        }
        fs::create_dir_all(dir)?;
        let workshop = self.workshop(dir, minecraft, client)?;
        for processor in self.profile.processors.iter().filter(|processor| processor.is_for_client()) {
            workshop.run(processor, java).await?;
        }
        let mut made = self.made.clone();
        for (file, path) in workshop.made.iter().filter(|(file, _)| file.is_file()) {
            let place = inside(&self.libraries, path).ok_or(Failure::LoaderFailed)?;
            made.insert(path.clone(), hand_over(file, &place)?);
        }
        download::write(&self.record, json!(made).to_string().as_bytes(), false)?;
        let _ = fs::remove_dir_all(dir);
        let _ = fs::remove_file(&self.installer.path);
        Ok(())
    }
}