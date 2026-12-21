import type { Player } from "../models";
import { PlayerService } from "../services/player.service";
import { RegisterView } from "../views/register.view";

/**
 * Presenter for competitor registration.
 * Validates input and persists the new player via PlayerService.
 */
export class RegisterPresenter {
  private view: RegisterView;
  private playerService: PlayerService;
  private onRegistered: (player: Player) => void;

  constructor(
    view: RegisterView,
    playerService: PlayerService,
    onRegistered: (player: Player) => void
  ) {
    this.view = view;
    this.playerService = playerService;
    this.onRegistered = onRegistered;
  }

  /**
   * Renders the registration view and binds form submission.
   */
  init(): void {
    this.view.render();
    this.view.onSubmit((name, icon) => {
      const trimmed = name.trim();
      if (trimmed.length < 2) {
        this.view.showError("Escribe un nombre de al menos 2 caracteres.");
        return;
      }

      const player = this.playerService.savePlayer(trimmed, icon);
      this.onRegistered(player);
    });
  }
}
