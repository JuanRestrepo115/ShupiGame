pub mod client;
pub mod server;

use std::net::Ipv4Addr;

pub const DEFAULT_PORT: u16 = 7878;

/// Encodes an IPv4 address into an 8-character uppercase hex room code.
pub fn encode_ip_to_code(ip: Ipv4Addr) -> String {
    let octets = ip.octets();
    format!(
        "{:02X}{:02X}{:02X}{:02X}",
        octets[0], octets[1], octets[2], octets[3]
    )
}

/// Resolves either an 8-char hex room code or an IP[:port] string into a host address.
pub fn decode_room_target(input: &str) -> Result<String, String> {
    let trimmed = input.trim();
    if trimmed.is_empty() {
        return Err("El código de sala no puede estar vacío.".to_string());
    }

    if trimmed.contains('.') {
        if trimmed.contains(':') {
            return Ok(trimmed.to_string());
        }
        return Ok(format!("{}:{}", trimmed, DEFAULT_PORT));
    }

    let upper = trimmed.to_uppercase();
    if upper.len() == 8 && upper.chars().all(|c| c.is_ascii_hexdigit()) {
        let a = u8::from_str_radix(&upper[0..2], 16).map_err(|e| e.to_string())?;
        let b = u8::from_str_radix(&upper[2..4], 16).map_err(|e| e.to_string())?;
        let c = u8::from_str_radix(&upper[4..6], 16).map_err(|e| e.to_string())?;
        let d = u8::from_str_radix(&upper[6..8], 16).map_err(|e| e.to_string())?;
        return Ok(format!("{}.{}.{}.{}:{}", a, b, c, d, DEFAULT_PORT));
    }

    Err("Código de sala inválido.".to_string())
}
