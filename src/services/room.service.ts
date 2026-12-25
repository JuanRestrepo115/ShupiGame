import { invoke } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import type { GameMode, Player, Room } from "../models";

/**
 * Service bridging frontend presenters with Rust's local Wi-Fi room commands.
 */
export class RoomService {
  /**
   * Starts a local WebSocket room on this device as the host.
   */
  async createRoom(hostPlayer: Player, mode: GameMode): Promise<Room> {
    return invoke<Room>("create_room", {
      hostPlayer,
      mode,
    });
  }

  /**
   * Joins an existing local room using its room code or IP address.
   */
  async joinRoom(player: Player, codeOrAddr: string): Promise<Room> {
    return invoke<Room>("join_room", {
      player,
      codeOrAddr,
    });
  }

  /**
   * Leaves the current room or stops the host server.
   */
  async leaveRoom(): Promise<void> {
    await invoke("leave_room");
  }

  /**
   * Adds a test bot to the currently hosted room.
   */
  async addBot(): Promise<Room> {
    return invoke<Room>("add_bot");
  }

  /**
   * Subscribes to real-time Room updates emitted by the Rust backend.
   */
  onRoomUpdated(handler: (room: Room) => void): Promise<UnlistenFn> {
    return listen<Room>("room-updated", (event) => {
      handler(event.payload);
    });
  }
}
