use std::net::{IpAddr, Ipv4Addr, SocketAddr};
use std::sync::Arc;

use axum::extract::ws::{Message, WebSocket, WebSocketUpgrade};
use axum::extract::State;
use axum::response::IntoResponse;
use axum::routing::get;
use axum::Router;
use futures_util::{SinkExt, StreamExt};
use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Emitter};
use tokio::net::TcpListener;
use tokio::sync::{broadcast, oneshot, Mutex};

use crate::models::{Player, Room};
use crate::network::{encode_ip_to_code, DEFAULT_PORT};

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

/// Handle to stop the running host WebSocket server.
pub struct HostHandle {
    shutdown_tx: Option<oneshot::Sender<()>>,
}

impl HostHandle {
    pub fn stop(&mut self) {
        if let Some(tx) = self.shutdown_tx.take() {
            let _ = tx.send(());
        }
    }
}

/// Detects the machine's local LAN IPv4 address, falling back to 127.0.0.1.
fn detect_local_ipv4() -> Ipv4Addr {
    if let Ok(IpAddr::V4(ipv4)) = local_ip_address::local_ip() {
        return ipv4;
    }
    Ipv4Addr::LOCALHOST
}

/// Starts the local WebSocket room server and returns the initial Room + stop handle.
pub async fn start_host_server(
    app: AppHandle,
    host_player: Player,
    mode: String,
) -> Result<(Room, HostHandle), String> {
    let ip = detect_local_ipv4();
    let code = encode_ip_to_code(ip);
    let host_address = format!("{}:{}", ip, DEFAULT_PORT);

    let initial_room = Room::new(code, host_player, host_address, mode);
    let room = Arc::new(Mutex::new(initial_room.clone()));
    let (tx, _) = broadcast::channel::<Room>(32);

    let state = ServerState {
        room: Arc::clone(&room),
        tx: tx.clone(),
        app,
    };

    let router = Router::new()
        .route("/ws", get(ws_handler))
        .with_state(state);

    let bind_addr: SocketAddr = format!("0.0.0.0:{}", DEFAULT_PORT)
        .parse()
        .map_err(|e| format!("Invalid bind address: {}", e))?;

    let listener = TcpListener::bind(bind_addr)
        .await
        .map_err(|e| format!("No se pudo abrir el puerto {}: {}", DEFAULT_PORT, e))?;

    let (shutdown_tx, shutdown_rx) = oneshot::channel::<()>();

    tauri::async_runtime::spawn(async move {
        let server = axum::serve(listener, router).with_graceful_shutdown(async move {
            let _ = shutdown_rx.await;
        });
        let _ = server.await;
    });

    Ok((
        initial_room,
        HostHandle {
            shutdown_tx: Some(shutdown_tx),
        },
    ))
}

async fn ws_handler(
    ws: WebSocketUpgrade,
    State(state): State<ServerState>,
) -> impl IntoResponse {
    ws.on_upgrade(move |socket| handle_socket(socket, state))
}

async fn handle_socket(socket: WebSocket, state: ServerState) {
    let (mut sender, mut receiver) = socket.split();
    let mut rx = state.tx.subscribe();
    let mut joined_player_id: Option<String> = None;

    // Forward broadcast room updates to this connected client.
    let send_task = tauri::async_runtime::spawn(async move {
        while let Ok(updated_room) = rx.recv().await {
            if let Ok(json) = serde_json::to_string(&updated_room) {
                if sender.send(Message::Text(json.into())).await.is_err() {
                    break;
                }
            }
        }
    });

    // Listen for incoming packets from this client.
    while let Some(Ok(msg)) = receiver.next().await {
        if let Message::Text(text) = msg {
            if let Ok(ClientPacket::Join { player }) = serde_json::from_str::<ClientPacket>(&text) {
                joined_player_id = Some(player.id.clone());

                let updated = {
                    let mut guard = state.room.lock().await;
                    if let Some(existing) = guard.players.iter_mut().find(|p| p.id == player.id) {
                        *existing = player;
                    } else {
                        guard.players.push(player);
                    }
                    guard.clone()
                };

                let _ = state.app.emit("room-updated", &updated);
                let _ = state.tx.send(updated);
            }
        }
    }

    // Remove the player when their WebSocket disconnects.
    if let Some(player_id) = joined_player_id {
        let updated = {
            let mut guard = state.room.lock().await;
            guard.players.retain(|p| p.id != player_id);
            guard.clone()
        };
        let _ = state.app.emit("room-updated", &updated);
        let _ = state.tx.send(updated);
    }

    send_task.abort();
}
