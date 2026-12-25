use std::sync::Arc;

use iroh::endpoint::{presets, Connection};
use iroh::Endpoint;
use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Emitter};
use tokio::sync::{broadcast, oneshot, Mutex};

use crate::models::{Player, Room};
use crate::network::{read_frame, write_frame, ALPN};

#[derive(Debug, Deserialize, Serialize)]
#[serde(tag = "type", rename_all = "camelCase")]
pub enum ClientPacket {
    Join { player: Player },
}

#[derive(Clone)]
struct ServerState {
    room: Arc<Mutex<Room>>,
    tx: broadcast::Sender<Room>,
    app: AppHandle,
}

/// Handle to stop or update the running Iroh host endpoint.
pub struct HostHandle {
    shutdown_tx: Option<oneshot::Sender<()>>,
    endpoint: Endpoint,
    room: Arc<Mutex<Room>>,
    tx: broadcast::Sender<Room>,
    app: AppHandle,
}

impl HostHandle {
    pub fn stop(&mut self) {
        if let Some(tx) = self.shutdown_tx.take() {
            let _ = tx.send(());
        }
        let endpoint = self.endpoint.clone();
        tauri::async_runtime::spawn(async move {
            endpoint.close().await;
        });
    }

    /// Adds a new test bot player to the room and broadcasts the update.
    pub async fn add_bot(&self) -> Room {
        let updated = {
            let mut guard = self.room.lock().await;
            let bot_num = guard
                .players
                .iter()
                .filter(|p| p.id.starts_with("bot-"))
                .count()
                + 1;
            let bot = Player::new(
                format!("bot-{}", bot_num),
                format!("Bot Prueba {}", bot_num),
                "🤖".to_string(),
                crate::models::room::INITIAL_MATCH_CHIPS,
            );
            guard.players.push(bot);
            guard.clone()
        };
        let _ = self.app.emit("room-updated", &updated);
        let _ = self.tx.send(updated.clone());
        updated
    }
}

/// Starts an Iroh P2P endpoint acting as the room host.
pub async fn start_host_server(
    app: AppHandle,
    host_player: Player,
    mode: String,
) -> Result<(Room, HostHandle), String> {
    let endpoint = Endpoint::builder(presets::N0)
        .alpns(vec![ALPN.to_vec()])
        .bind()
        .await
        .map_err(|e| format!("No se pudo iniciar Iroh P2P: {}", e))?;

    let code = endpoint.id().to_string();
    let initial_room = Room::new(code, host_player, "P2P (Iroh)".to_string(), mode);
    let room = Arc::new(Mutex::new(initial_room.clone()));
    let (tx, _) = broadcast::channel::<Room>(32);

    let state = ServerState {
        room: Arc::clone(&room),
        tx: tx.clone(),
        app: app.clone(),
    };

    let (shutdown_tx, mut shutdown_rx) = oneshot::channel::<()>();
    let accept_endpoint = endpoint.clone();

    tauri::async_runtime::spawn(async move {
        loop {
            tokio::select! {
                _ = &mut shutdown_rx => {
                    break;
                }
                incoming = accept_endpoint.accept() => {
                    let Some(incoming) = incoming else {
                        break;
                    };
                    let conn_state = state.clone();
                    tauri::async_runtime::spawn(async move {
                        if let Ok(conn) = incoming.await {
                            handle_connection(conn, conn_state).await;
                        }
                    });
                }
            }
        }
    });

    Ok((
        initial_room,
        HostHandle {
            shutdown_tx: Some(shutdown_tx),
            endpoint,
            room,
            tx,
            app,
        },
    ))
}

async fn handle_connection(conn: Connection, state: ServerState) {
    let Ok((mut send, mut recv)) = conn.accept_bi().await else {
        return;
    };

    let mut rx = state.tx.subscribe();

    // Wait for initial Join packet.
    let joined_player_id = if let Ok(ClientPacket::Join { player }) =
        read_frame::<ClientPacket>(&mut recv).await
    {
        let player_id = player.id.clone();

        let updated = {
            let mut guard = state.room.lock().await;
            let mut joining = player;
            joining.chips = crate::models::room::INITIAL_MATCH_CHIPS;
            if let Some(existing) = guard.players.iter_mut().find(|p| p.id == joining.id) {
                *existing = joining;
            } else {
                guard.players.push(joining);
            }
            guard.clone()
        };

        let _ = write_frame(&mut send, &updated).await;
        let _ = state.app.emit("room-updated", &updated);
        let _ = state.tx.send(updated);
        player_id
    } else {
        return;
    };

    // Stream subsequent room updates until peer disconnects.
    loop {
        tokio::select! {
            msg = rx.recv() => {
                match msg {
                    Ok(updated_room) => {
                        if write_frame(&mut send, &updated_room).await.is_err() {
                            break;
                        }
                    }
                    Err(broadcast::error::RecvError::Lagged(_)) => continue,
                    Err(broadcast::error::RecvError::Closed) => break,
                }
            }
            _ = conn.closed() => {
                break;
            }
        }
    }

    let updated = {
        let mut guard = state.room.lock().await;
        guard.players.retain(|p| p.id != joined_player_id);
        guard.clone()
    };
    let _ = state.app.emit("room-updated", &updated);
    let _ = state.tx.send(updated);
}
