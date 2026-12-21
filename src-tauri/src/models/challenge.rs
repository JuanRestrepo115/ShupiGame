use serde::{Deserialize, Serialize};

/// Representa un reto físico 1v1 en Shupi Duel.
/// `chips` es la apuesta base que pone cada uno de los dos competidores al iniciar.
/// Las apuestas del pool de los espectadores se manejan por aparte.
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
