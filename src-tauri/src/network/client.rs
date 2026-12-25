use iroh::endpoint::presets;
use iroh::{Endpoint, EndpointId};
use tauri::{AppHandle, Emitter};
use tokio::sync::oneshot;

use crate::models::{Player, Room};
use crate::network::server::ClientPacket;
use crate::network::{read_frame, write_frame, ALPN};

/// Handle to disconnect an active Iroh client session.
pub struct ClientHandle {
    disconnect_tx: Option<oneshot::Sender<()>>,
    endpoint: Endpoint,
}

impl ClientHandle {
    pub fn disconnect(&mut self) {
        if let Some(tx) = self.disconnect_tx.take() {
            let _ = tx.send(());
        }
        let endpoint = self.endpoint.clone();
        tauri::async_runtime::spawn(async move {
            endpoint.close().await;
        });
    }
}

/// Connects to an Iroh P2P host using its room code (EndpointId) and streams Room updates.
pub async fn connect_to_host(
    app: AppHandle,
    host_code: String,
    player: Player,
) -> Result<(Room, ClientHandle), String> {
    let trimmed = host_code.trim();
    let host_id: EndpointId = trimmed
        .parse()
        .map_err(|_| "Código de sala Iroh inválido. Verifica que esté completo.".to_string())?;

    let endpoint = Endpoint::builder(presets::N0)
        .bind()
        .await
        .map_err(|e| format!("No se pudo iniciar Iroh P2P: {}", e))?;

    let conn = tokio::time::timeout(
        std::time::Duration::from_secs(15),
        endpoint.connect(host_id, ALPN),
    )
    .await
    .map_err(|_| "Tiempo de espera agotado al conectar con el anfitrión.".to_string())?
    .map_err(|e| format!("No se pudo conectar por P2P: {}", e))?;

    let (mut send, mut recv) = conn
        .open_bi()
        .await
        .map_err(|e| format!("Error abriendo canal P2P: {}", e))?;

    write_frame(&mut send, &ClientPacket::Join { player }).await?;

    let initial_room: Room = read_frame(&mut recv).await?;

    let (disconnect_tx, mut disconnect_rx) = oneshot::channel::<()>();

    tauri::async_runtime::spawn(async move {
        loop {
            tokio::select! {
                _ = &mut disconnect_rx => {
                    conn.close(0u32.into(), b"leave");
                    break;
                }
                result = read_frame::<Room>(&mut recv) => {
                    match result {
                        Ok(room) => {
                            let _ = app.emit("room-updated", &room);
                        }
                        Err(_) => break,
                    }
                }
            }
        }
    });

    Ok((
        initial_room,
        ClientHandle {
            disconnect_tx: Some(disconnect_tx),
            endpoint,
        },
    ))
}
