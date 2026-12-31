use std::fs::File;
use std::io::{self, Read, Seek, SeekFrom};
use std::path::Path;

const MARK: &[u8; 16] = b"PUFFERLY-PACKAGE";
const SIZE_LENGTH: u64 = 8;
const TAIL_LENGTH: u64 = SIZE_LENGTH + MARK.len() as u64;

struct Place {
    start: u64,
    size: u64
}

fn find(file: &mut File) -> io::Result<Option<Place>> {
    let length = file.metadata()?.len();
    let Some(end) = length.checked_sub(TAIL_LENGTH) else { return Ok(None) };
    let (mut size, mut mark) = ([0; SIZE_LENGTH as usize], [0; MARK.len()]);
    file.seek(SeekFrom::Start(end))?;
    file.read_exact(&mut size)?;
    file.read_exact(&mut mark)?;
    let size = u64::from_le_bytes(size);
    Ok(end.checked_sub(size).filter(|_| &mark == MARK).map(|start| Place { start, size }))
}

fn own_file() -> io::Result<File> {
    File::open(std::env::current_exe()?)
}

fn missing() -> io::Error {
    io::Error::new(io::ErrorKind::NotFound, "the package is missing")
}

fn unpack_from(file: &mut File, to: &Path) -> io::Result<()> {
    let Place { start, size } = find(file)?.ok_or_else(missing)?;
    file.seek(SeekFrom::Start(start))?;
    let copied = io::copy(&mut file.take(size), &mut File::create(to)?)?;
    if copied == size { Ok(()) } else { Err(missing()) }
}

pub fn is_inside() -> bool {
    own_file().and_then(|mut file| find(&mut file)).is_ok_and(|place| place.is_some())
}

pub fn launcher_size() -> u64 {
    own_file().and_then(|mut file| find(&mut file)).ok().flatten().map_or(0, |place| place.start)
}

pub fn unpack(to: &Path) -> io::Result<()> {
    unpack_from(&mut own_file()?, to)
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::fs;

    #[test]
    fn finds_the_package_after_the_launcher() {
        let dir = std::env::temp_dir().join(format!("pufferly-{}", uuid::Uuid::new_v4()));
        fs::create_dir_all(&dir).unwrap();
        let (setup, package) = (dir.join("setup"), dir.join("package"));
        fs::write(&setup, [b"launcher".as_slice(), b"files", &5_u64.to_le_bytes(), MARK].concat()).unwrap();
        let mut file = File::open(&setup).unwrap();
        assert_eq!(find(&mut file).unwrap().unwrap().start, 8);
        unpack_from(&mut file, &package).unwrap();
        assert_eq!(fs::read(&package).unwrap(), b"files");
        for broken in [b"launcher".to_vec(), [b"files".as_slice(), &90_u64.to_le_bytes(), MARK].concat()] {
            fs::write(&setup, broken).unwrap();
            assert!(find(&mut File::open(&setup).unwrap()).unwrap().is_none());
        }
        fs::remove_dir_all(dir).unwrap();
    }
}