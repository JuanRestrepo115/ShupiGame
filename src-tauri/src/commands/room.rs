use std::sync::Arc;

use tauri::{AppHandle, State};
use tokio::sync::Mutex;

use crate::models::{Player, Room};
use crate::network::client::{connect_to_host, ClientHandle};
use crate::network::decode_room_target;
use crate::network::server::{start_host_server, HostHandle};

/// Holds the active host server or client connection for this device.
#[derive(Default)]
pub struct NetworkState {
    host: Arc<Mutex<Option<HostHandle>>>,
    client: Arc<Mutex<Option<ClientHandle>>>,
}

impl NetworkState {
    async fn stop_all(&self) {
        if let Some(mut handle) = self.host.lock().await.take() {
            handle.stop();
        }
        if let Some(mut handle) = self.client.lock().await.take() {
            handle.disconnect();
        }
    }
}

/// Starts a local Wi-Fi room on this device and returns the initial Room state.
#[tauri::command]
pub async fn create_room(
    app: AppHandle,
    state: State<'_, NetworkState>,
    host_player: Player,
    mode: String,
) -> Result<Room, String> {
    if mode != "normal" {
        return Err("Por el momento solo está disponible el modo Normal.".to_string());
    }

    state.stop_all().await;

    let (room, handle) = start_host_server(app, host_player, mode).await?;
    *state.host.lock().await = Some(handle);
    Ok(room)
}

/// Connects to an existing local Wi-Fi room using a room code or IP address.
#[tauri::command]
pub async fn join_room(
    app: AppHandle,
    state: State<'_, NetworkState>,
    player: Player,
    code_or_addr: String,
) -> Result<Room, String> {
    let target_addr = decode_room_target(&code_or_addr)?;
    state.stop_all().await;

    let (room, handle) = connect_to_host(app, target_addr, player).await?;
    *state.client.lock().await = Some(handle);
    Ok(room)
}

/// Stops any active host server or disconnects from the current room.
#[tauri::command]
pub async fn leave_room(state: State<'_, NetworkState>) -> Result<(), String> {
    state.stop_all().await;
    Ok(())
}
