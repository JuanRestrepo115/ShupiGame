pub mod client;
pub mod server;

use iroh::endpoint::{RecvStream, SendStream};

/// Application-Layer Protocol Negotiation identifier for Shupi Duel P2P rooms.
pub const ALPN: &[u8] = b"shupi-duel/room/1";

/// Writes a length-prefixed JSON frame onto a QUIC send stream.
pub async fn write_frame<T: serde::Serialize>(
    send: &mut SendStream,
    value: &T,
) -> Result<(), String> {
    let bytes = serde_json::to_vec(value).map_err(|e| format!("Serialize error: {}", e))?;
    let len = bytes.len() as u32;
    send.write_all(&len.to_be_bytes())
        .await
        .map_err(|e| format!("Write length error: {}", e))?;
    send.write_all(&bytes)
        .await
        .map_err(|e| format!("Write payload error: {}", e))?;
    Ok(())
}

/// Reads a length-prefixed JSON frame from a QUIC receive stream.
pub async fn read_frame<T: serde::de::DeserializeOwned>(
    recv: &mut RecvStream,
) -> Result<T, String> {
    let mut len_buf = [0u8; 4];
    recv.read_exact(&mut len_buf)
        .await
        .map_err(|e| format!("Read length error: {}", e))?;
    let len = u32::from_be_bytes(len_buf) as usize;
    let mut buf = vec![0u8; len];
    recv.read_exact(&mut buf)
        .await
        .map_err(|e| format!("Read payload error: {}", e))?;
    serde_json::from_slice(&buf).map_err(|e| format!("Deserialize error: {}", e))
}
