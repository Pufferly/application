const LEAST_MB: u64 = 1024;
const MODS_MB: u64 = 1536;

pub fn enough_mb(version: &str, has_mods: bool, most_ram_mb: u64) -> u64 {
    let mut numbers = version.split(".").map(|part| part.parse::<u32>().unwrap_or(0));
    let wanted = match (numbers.next(), numbers.next()) {
        (Some(1), Some(..13)) => 1536,
        (Some(1), Some(13..18)) => 2048,
        _ => 2560
    };
    let wanted = if has_mods { wanted + MODS_MB } else { wanted };
    wanted.min((most_ram_mb / 2).max(LEAST_MB))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn newer_versions_get_more_memory_but_never_all_of_it() {
        assert_eq!(["1.7.10", "1.16.5", "1.21.4", "26.4.1"].map(|version| enough_mb(version, false, 16_384)), [1536, 2048, 2560, 2560]);
        assert_eq!((enough_mb("26.4.1", false, 4096), enough_mb("26.4.1", false, 1024)), (2048, 1024));
    }

    #[test]
    fn mods_get_more_memory_too() {
        assert_eq!((enough_mb("1.20.1", true, 16_384), enough_mb("1.20.1", true, 4096)), (4096, 2048));
    }
}