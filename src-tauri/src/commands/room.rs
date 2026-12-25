use std::sync::Arc;

use tauri::{AppHandle, State};
use tokio::sync::Mutex;

use crate::models::{Player, Room};
use crate::network::client::{connect_to_host, ClientHandle};
use crate::network::server::{start_host_server, HostHandle};

/// Holds the active Iroh host endpoint or client connection for this device.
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

/// Starts an Iroh P2P room on this device and returns the initial Room state.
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

/// Connects to an existing Iroh P2P room using the host's room code.
#[tauri::command]
pub async fn join_room(
    app: AppHandle,
    state: State<'_, NetworkState>,
    player: Player,
    code_or_addr: String,
) -> Result<Room, String> {
    state.stop_all().await;

    let (room, handle) = connect_to_host(app, code_or_addr, player).await?;
    *state.client.lock().await = Some(handle);
    Ok(room)
}

/// Stops any active host server or disconnects from the current room.
#[tauri::command]
pub async fn leave_room(state: State<'_, NetworkState>) -> Result<(), String> {
    state.stop_all().await;
    Ok(())
}

/// Adds a test bot to the currently hosted room.
#[tauri::command]
pub async fn add_bot(state: State<'_, NetworkState>) -> Result<Room, String> {
    let guard = state.host.lock().await;
    let Some(handle) = guard.as_ref() else {
        return Err("Solo el anfitrión puede añadir bots.".to_string());
    };
    Ok(handle.add_bot().await)
}
