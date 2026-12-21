use serde::{Deserialize, Serialize};

/// Represents a competitor/player inside a Shupi Duel room.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Player {
    pub id: String,
    pub icon: String,
    pub name: String,
    pub chips: u32,
    pub wins: u32,
    pub losses: u32,
}

impl Player {
    pub fn new(id: String, name: String, icon: String, initial_chips: u32) -> Self {
        Self {
            id,
            icon,
            name,
            chips: initial_chips,
            wins: 0,
            losses: 0,
        }
    }
}
