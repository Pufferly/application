use std::time::Duration;

const FIRST_PAUSE: Duration = Duration::from_secs(2);
const LONGEST_PAUSE: Duration = Duration::from_secs(30);
const MOST_DOUBLINGS: u32 = 4;

pub fn pause(attempt: u32, spread: Duration, random: f64) -> Duration {
    let longest = (FIRST_PAUSE * 2u32.pow(attempt.min(MOST_DOUBLINGS))).min(LONGEST_PAUSE);
    longest.max(spread).mul_f64(random)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn waits_longer_after_each_failure() {
        assert_eq!(pause(0, Duration::ZERO, 1.0), Duration::from_secs(2));
        assert_eq!(pause(2, Duration::ZERO, 1.0), Duration::from_secs(8));
        assert_eq!(pause(50, Duration::ZERO, 1.0), LONGEST_PAUSE);
    }

    #[test]
    fn spreads_a_crowd_of_launchers() {
        assert_eq!(pause(0, Duration::from_secs(60), 0.5), Duration::from_secs(30));
        assert_eq!(pause(3, Duration::ZERO, 0.0), Duration::ZERO);
    }
}