use serde::{Deserialize, Serialize};

use super::Player;

pub const INITIAL_MATCH_CHIPS: u32 = 10;

/// Represents an active local P2P match room.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Room {
    pub code: String,
    pub host_id: String,
    pub host_address: String,
    pub mode: String,
    pub players: Vec<Player>,
}

impl Room {
    pub fn new(code: String, mut host: Player, host_address: String, mode: String) -> Self {
        host.chips = INITIAL_MATCH_CHIPS;
        let host_id = host.id.clone();
        let test_bot = Player::new(
            "bot-test".to_string(),
            "Bot Prueba".to_string(),
            "🤖".to_string(),
            INITIAL_MATCH_CHIPS,
        );
        Self {
            code,
            host_id,
            host_address,
            mode,
            players: vec![host, test_bot],
        }
    }
}
