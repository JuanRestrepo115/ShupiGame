use futures_util::{SinkExt, StreamExt};
use tauri::{AppHandle, Emitter};
use tokio::sync::oneshot;
use tokio_tungstenite::connect_async;
use tokio_tungstenite::tungstenite::Message;

use crate::models::{Player, Room};
use crate::network::server::ClientPacket;

/// Handle to disconnect an active WebSocket client session.
pub struct ClientHandle {
    disconnect_tx: Option<oneshot::Sender<()>>,
}

impl ClientHandle {
    pub fn disconnect(&mut self) {
        if let Some(tx) = self.disconnect_tx.take() {
            let _ = tx.send(());
        }
    }
}

/// Connects to a host WebSocket room, sends the local player, and streams Room updates.
pub async fn connect_to_host(
    app: AppHandle,
    host_address: String,
    player: Player,
) -> Result<(Room, ClientHandle), String> {
    let url = format!("ws://{}/ws", host_address);
    let (ws_stream, _) = connect_async(&url)
        .await
        .map_err(|e| format!("No se pudo conectar a {}: {}", host_address, e))?;

    let (mut write, mut read) = ws_stream.split();

    let join_packet = ClientPacket::Join { player };
    let payload = serde_json::to_string(&join_packet).map_err(|e| e.to_string())?;
    write
        .send(Message::Text(payload.into()))
        .await
        .map_err(|e| format!("Error enviando datos al anfitrión: {}", e))?;

    // Wait for the initial Room snapshot from the host.
    let initial_room = loop {
        match read.next().await {
            Some(Ok(Message::Text(text))) => {
                if let Ok(room) = serde_json::from_str::<Room>(&text) {
                    break room;
                }
            }
            Some(Ok(_)) => continue,
            Some(Err(e)) => return Err(format!("Error leyendo respuesta del anfitrión: {}", e)),
            None => return Err("El anfitrión cerró la conexión.".to_string()),
        }
    };

    let (disconnect_tx, mut disconnect_rx) = oneshot::channel::<()>();

    tauri::async_runtime::spawn(async move {
        loop {
            tokio::select! {
                _ = &mut disconnect_rx => {
                    let _ = write.close().await;
                    break;
                }
                next_msg = read.next() => {
                    match next_msg {
                        Some(Ok(Message::Text(text))) => {
                            if let Ok(room) = serde_json::from_str::<Room>(&text) {
                                let _ = app.emit("room-updated", &room);
                            }
                        }
                        Some(Ok(Message::Close(_))) | None => break,
                        Some(Ok(_)) => {}
                        Some(Err(_)) => break,
                    }
                }
            }
        }
    });

    Ok((
        initial_room,
        ClientHandle {
            disconnect_tx: Some(disconnect_tx),
        },
    ))
}
