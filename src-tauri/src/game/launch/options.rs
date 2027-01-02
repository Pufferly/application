use std::fs;
use std::io;
use std::path::Path;

const OPTIONS_FILE: &str = "options.txt";
const WELCOME: &str = "onboardAccessibility:";

pub fn skip_welcome(instance: &Path) -> io::Result<()> {
    let path = instance.join(OPTIONS_FILE);
    let saved = match fs::read_to_string(&path) {
        Err(error) if error.kind() == io::ErrorKind::NotFound => String::new(),
        saved => saved?
    };
    if saved.lines().any(|line| line.starts_with(WELCOME)) {
        return Ok(());
    }
    let gap = if saved.is_empty() || saved.ends_with("\n") { "" } else { "\n" };
    fs::create_dir_all(instance)?;
    fs::write(path, format!("{saved}{gap}{WELCOME}false\n"))
}

#[cfg(test)]
mod tests {
    use super::*;
    use uuid::Uuid;

    #[test]
    fn the_welcome_screen_is_skipped_and_other_options_stay() {
        let instance = std::env::temp_dir().join(format!("pufferly-{}", Uuid::new_v4()));
        let path = instance.join(OPTIONS_FILE);
        skip_welcome(&instance).unwrap();
        assert_eq!(fs::read_to_string(&path).unwrap(), "onboardAccessibility:false\n");
        for (before, after) in [("fov:0.5", "fov:0.5\nonboardAccessibility:false\n"), ("onboardAccessibility:true\nfov:0.5", "onboardAccessibility:true\nfov:0.5")] {
            fs::write(&path, before).unwrap();
            skip_welcome(&instance).unwrap();
            assert_eq!(fs::read_to_string(&path).unwrap(), after);
        }
        fs::remove_dir_all(instance).unwrap();
    }
}