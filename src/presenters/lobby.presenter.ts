import type { UnlistenFn } from "@tauri-apps/api/event";
import type { Player, Room } from "../models";
import { RoomService } from "../services/room.service";
import { LobbyView } from "../views/lobby.view";

export interface LobbyActions {
  onLeave: () => void;
  onStartMatch: (room: Room) => void;
}

/**
 * Presenter managing real-time room updates inside the Lobby screen.
 */
export class LobbyPresenter {
  private view: LobbyView;
  private room: Room;
  private currentPlayer: Player;
  private roomService: RoomService;
  private actions: LobbyActions;
  private unlisten: UnlistenFn | null = null;

  constructor(
    view: LobbyView,
    initialRoom: Room,
    currentPlayer: Player,
    roomService: RoomService,
    actions: LobbyActions
  ) {
    this.view = view;
    this.room = initialRoom;
    this.currentPlayer = currentPlayer;
    this.roomService = roomService;
    this.actions = actions;
  }

  /**
   * Renders the lobby and subscribes to live room updates from Rust.
   */
  async init(): Promise<void> {
    this.renderAndBind();
    this.unlisten = await this.roomService.onRoomUpdated((updatedRoom) => {
      this.room = updatedRoom;
      this.renderAndBind();
    });
  }

  private renderAndBind(): void {
    this.view.render(this.room, this.currentPlayer.id);

    this.view.onLeaveClick(async () => {
      await this.cleanup();
      await this.roomService.leaveRoom();
      this.actions.onLeave();
    });

    this.view.onAddBotClick(() => {
      void this.roomService.addBot();
    });

    this.view.onStartMatchClick(() => {
      if (this.room.players.length < 3) return;
      this.actions.onStartMatch(this.room);
    });
  }

  private async cleanup(): Promise<void> {
    if (this.unlisten) {
      this.unlisten();
      this.unlisten = null;
    }
  }
}
