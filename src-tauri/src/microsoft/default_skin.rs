use uuid::Uuid;

const SKINS: [&str; 18] = [
    "46acd06e8483b176e8ea39fc12fe105eb3a2a4970f5100057e9d84d4b60bdfa7",
    "6ac6ca262d67bcfb3dbc924ba8215a18195497c780058a5749de674217721892",
    "fece7017b1bb13926d1158864b283b8b930271f80a90482f174cca6a17e88236",
    "226c617fde5b1ba569aa08bd2cb6fd84c93337532a872b3eb7bf66bdd5b395f8",
    "7cb3ba52ddd5cc82c0b050c3f920f87da36add80165846f479079663805433db",
    "6c160fbd16adbc4bff2409e70180d911002aebcfa811eb6ec3d1040761aea6dd",
    "d5c4ee5ce20aed9e33e866c66caa37178606234b3721084bf01d13320fb2eb3f",
    "b66bc80f002b10371e2fa23de6f230dd5e2f3affc2e15786f65bc9be4c6eb71a",
    "eee522611005acf256dbd152e992c60c0bb7978cb0f3127807700e478ad97664",
    "1abc803022d8300ab7578b189294cce39622d9a404cdc00d3feacfdf45be6981",
    "4c05ab9e07b3505dc3ec11370c3bdce5570ad2fb2b562e9b9dd9cf271f81aa44",
    "daf3d88ccb38f11f74814e92053d92f7728ddb1a7955652a60e30cb27ae6659f",
    "e5cdc3243b2153ab28a159861be643a4fc1e3c17d291cdd3e57a7f370ad676f3",
    "dc0fcfaf2aa040a83dc0de4e56058d1bbb2ea40157501f3e7d15dc245e493095",
    "90e75cd429ba6331cd210b9bd19399527ee3bab467b5a9f61cb8a27b177f6789",
    "31f477eb1a7beee631c2ca64d06f8f68fa93a3386d04452ab27f43acdf1b60cb",
    "a3bd16079f764cd541e072e888fe43885e711f98658323db0f9a6045da91ee7a",
    "f5dddb41dcafef616e959c2817808e0be741c89ffbfed39134a13e75b811863d"
];

fn place_of(player: Uuid) -> usize {
    let hash = player.as_bytes().chunks_exact(4).fold(0, |hash, word| {
        hash ^ i32::from_be_bytes([word[0], word[1], word[2], word[3]])
    });
    hash.rem_euclid(SKINS.len() as i32) as usize
}

pub fn texture_of(player: Uuid) -> &'static str {
    SKINS[place_of(player)]
}

#[cfg(test)]
mod tests {
    use super::*;
    use uuid::uuid;

    #[test]
    fn a_player_without_a_skin_looks_the_same_as_in_the_game() {
        assert_eq!(place_of(Uuid::nil()), 0);
        assert_eq!(place_of(uuid!("00000000-0000-0000-0000-00000000000f")), 15);
        assert_eq!(place_of(uuid!("00000000-0000-0000-0000-000000000012")), 0);
        assert_eq!(place_of(uuid!("ffffffff-0000-0000-0000-000000000000")), 17);
    }
}