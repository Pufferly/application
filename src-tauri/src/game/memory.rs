const LEAST_MB: u64 = 1024;

pub fn enough_mb(version: &str, most_ram_mb: u64) -> u64 {
    let mut numbers = version.split('.').map(|part| part.parse::<u32>().unwrap_or(0));
    let wanted = match (numbers.next(), numbers.next()) {
        (Some(1), Some(..13)) => 1536,
        (Some(1), Some(13..18)) => 2048,
        _ => 2560
    };
    wanted.min((most_ram_mb / 2).max(LEAST_MB))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn newer_versions_get_more_memory_but_never_all_of_it() {
        assert_eq!(["1.7.10", "1.16.5", "1.21.4", "26.4.1"].map(|version| enough_mb(version, 16_384)), [1536, 2048, 2560, 2560]);
        assert_eq!((enough_mb("26.4.1", 4096), enough_mb("26.4.1", 1024)), (2048, 1024));
    }
}