const SCREEN_SHARE: f64 = 0.8;
const COMFORTABLE_SIZE: (f64, f64) = (1200.0, 700.0);

#[derive(Debug, PartialEq)]
pub struct Area {
    pub x: f64,
    pub y: f64,
    pub width: f64,
    pub height: f64
}

fn length_in(available: f64, comfortable: f64) -> f64 {
    (available * SCREEN_SHARE).max(comfortable).min(available).round()
}

pub fn placed_in(screen: &Area) -> Area {
    let width = length_in(screen.width, COMFORTABLE_SIZE.0);
    let height = length_in(screen.height, COMFORTABLE_SIZE.1);
    Area {
        x: (screen.x + (screen.width - width) / 2.0).round(),
        y: (screen.y + (screen.height - height) / 2.0).round(),
        width,
        height
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn takes_most_of_a_large_screen() {
        let placed = placed_in(&Area { x: 0.0, y: 0.0, width: 1920.0, height: 1040.0 });
        assert_eq!(placed, Area { x: 192.0, y: 104.0, width: 1536.0, height: 832.0 });
    }

    #[test]
    fn never_leaves_a_small_screen() {
        let placed = placed_in(&Area { x: 0.0, y: 0.0, width: 1093.0, height: 574.0 });
        assert_eq!(placed, Area { x: 0.0, y: 0.0, width: 1093.0, height: 574.0 });
    }

    #[test]
    fn respects_a_screen_beside_another() {
        let placed = placed_in(&Area { x: -1280.0, y: 40.0, width: 1280.0, height: 984.0 });
        assert_eq!(placed, Area { x: -1240.0, y: 139.0, width: 1200.0, height: 787.0 });
    }
}