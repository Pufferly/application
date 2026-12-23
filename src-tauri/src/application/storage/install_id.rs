use std::fs;
use std::path::Path;
use uuid::Uuid;

const FILE_NAME: &str = "install-id";

pub fn read_or_create(data_dir: &Path) -> Uuid {
    let path = data_dir.join(FILE_NAME);
    let saved = fs::read_to_string(&path).ok().and_then(|text| text.trim().parse().ok());
    saved.unwrap_or_else(|| {
        let id = Uuid::new_v4();
        let _ = fs::create_dir_all(data_dir).and_then(|()| fs::write(path, id.to_string()));
        id
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn stays_the_same_until_the_file_is_broken() {
        let dir = std::env::temp_dir().join(format!("pufferly-{}", Uuid::new_v4()));
        let id = read_or_create(&dir);
        assert_eq!(read_or_create(&dir), id);
        fs::write(dir.join(FILE_NAME), "broken").unwrap();
        assert_ne!(read_or_create(&dir), id);
        fs::remove_dir_all(dir).unwrap();
    }
}