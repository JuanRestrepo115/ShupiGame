use serde::{Deserialize, Serialize};

use super::{Bet, Challenge};

/// Possible states of a 1v1 duel.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum DuelStatus {
    Betting,
    InProgress,
    Finished,
}

/// Represents a 1v1 duel between two competitors on a physical challenge,
/// along with the spectator betting pool.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Duel {
    pub id: String,
    pub challenge: Challenge,
    pub player_a_id: String,
    pub player_b_id: String,
    pub status: DuelStatus,
    pub bets: Vec<Bet>,
    pub winner_id: Option<String>,
}

impl Duel {
    pub fn new(id: String, challenge: Challenge, player_a_id: String, player_b_id: String) -> Self {
        Self {
            id,
            challenge,
            player_a_id,
            player_b_id,
            status: DuelStatus::Betting,
            bets: Vec::new(),
            winner_id: None,
        }
    }
}
