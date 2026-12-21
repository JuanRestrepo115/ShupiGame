use serde::{Deserialize, Serialize};

/// Represents a 1v1 physical challenge in Shupi Duel.
/// `chips` is the base stake each of the two competitors puts up when starting.
/// Spectator pool bets are handled separately.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Challenge {
    pub id: String,
    pub icon: String,
    pub name: String,
    pub description: String,
    pub chips: u32,
}

impl Challenge {
    pub fn new(id: String, name: String, description: String, chips: u32, icon: String) -> Self {
        Self {
            id,
            icon,
            name,
            description,
            chips,
        }
    }
}
