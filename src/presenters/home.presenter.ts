import type { Player } from "../models";
import { PlayerService } from "../services/player.service";
import { HomeView } from "../views/home.view";

export interface HomeActions {
  onCreateMatch: (player: Player) => void;
  onJoinMatch: (player: Player, roomCode: string) => void;
  onJoinWithQr: (player: Player) => void;
  onResetProfile: () => void;
  onOpenSettings: () => void;
}

/**
 * Presenter for the Home screen (Create or Join a match).
 */
export class HomePresenter {
  private view: HomeView;
  private player: Player;
  private playerService: PlayerService;
  private actions: HomeActions;

  constructor(
    view: HomeView,
    player: Player,
    playerService: PlayerService,
    actions: HomeActions
  ) {
    this.view = view;
    this.player = player;
    this.playerService = playerService;
    this.actions = actions;
  }

  /**
   * Renders the Home screen and binds user actions.
   */
  init(): void {
    this.view.render(this.player);

    this.view.onCreateMatch(() => {
      this.actions.onCreateMatch(this.player);
    });

    this.view.onJoinMatch((code) => {
      const trimmed = code.trim();
      if (trimmed.length === 0) {
        this.view.showError("Ingresa un código de sala válido.");
        return;
      }
      this.actions.onJoinMatch(this.player, trimmed);
    });

    this.view.onJoinQrClick(() => {
      this.actions.onJoinWithQr(this.player);
    });

    this.view.onSwitchProfile(() => {
      this.playerService.clearPlayer();
      this.actions.onResetProfile();
    });

    this.view.onOpenSettings(() => {
      this.actions.onOpenSettings();
    });
  }
}
