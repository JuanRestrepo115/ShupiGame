use serde::{Deserialize, Serialize};

use super::Player;

/// Represents an active local Wi-Fi match room.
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
    pub fn new(code: String, host: Player, host_address: String, mode: String) -> Self {
        let host_id = host.id.clone();
        Self {
            code,
            host_id,
            host_address,
            mode,
            players: vec![host],
        }
    }
}
