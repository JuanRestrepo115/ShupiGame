mod commands;
mod models;
mod network;

use commands::room::{add_bot, create_room, join_room, leave_room, NetworkState};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .manage(NetworkState::default())
        .invoke_handler(tauri::generate_handler![
            create_room,
            join_room,
            leave_room,
            add_bot
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
