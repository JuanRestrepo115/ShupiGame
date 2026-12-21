use serde::{Deserialize, Serialize};

/// Represents an individual spectator bet inside a duel's betting pool.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Bet {
    pub id: String,
    pub bettor_id: String,
    pub picked_player_id: String,
    pub amount: u32,
}

/// Computed summary of the betting pool for a 1v1 duel.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PoolSummary {
    pub total_pool: u32,
    pub total_on_a: u32,
    pub total_on_b: u32,
    pub odds_a: f64,
    pub odds_b: f64,
}

impl PoolSummary {
    /// Calculates pool totals and multipliers for both competitors.
    pub fn from_bets(bets: &[Bet], player_a_id: &str, player_b_id: &str) -> Self {
        let mut total_on_a: u32 = 0;
        let mut total_on_b: u32 = 0;

        for bet in bets {
            if bet.picked_player_id == player_a_id {
                total_on_a += bet.amount;
            } else if bet.picked_player_id == player_b_id {
                total_on_b += bet.amount;
            }
        }

        let total_pool = total_on_a + total_on_b;
        let odds_a = if total_on_a > 0 {
            ((total_pool as f64 / total_on_a as f64) * 100.0).round() / 100.0
        } else {
            0.0
        };
        let odds_b = if total_on_b > 0 {
            ((total_pool as f64 / total_on_b as f64) * 100.0).round() / 100.0
        } else {
            0.0
        };

        Self {
            total_pool,
            total_on_a,
            total_on_b,
            odds_a,
            odds_b,
        }
    }
}
