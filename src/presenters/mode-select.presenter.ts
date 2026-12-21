import type { GameMode } from "../models";
import { ModeSelectView } from "../views/mode-select.view";

export interface ModeSelectActions {
  onSelectMode: (mode: GameMode) => void;
  onBack: () => void;
}

/**
 * Presenter for the game mode selection screen.
 */
export class ModeSelectPresenter {
  private view: ModeSelectView;
  private actions: ModeSelectActions;

  constructor(view: ModeSelectView, actions: ModeSelectActions) {
    this.view = view;
    this.actions = actions;
  }

  /**
   * Renders the mode selection view and binds user actions.
   */
  init(): void {
    this.view.render();

    this.view.onSelectMode((mode) => {
      this.actions.onSelectMode(mode);
    });

    this.view.onBackClick(() => {
      this.actions.onBack();
    });
  }
}
