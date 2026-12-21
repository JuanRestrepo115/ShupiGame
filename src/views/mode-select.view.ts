import { GAME_MODE_OPTIONS, type GameMode } from "../models";

/**
 * View for selecting the match mode before opening a room.
 */
export class ModeSelectView {
  private container: HTMLElement;
  private backBtn: HTMLButtonElement | null = null;
  private modeListEl: HTMLElement | null = null;
  private errorEl: HTMLElement | null = null;

  constructor(container: HTMLElement) {
    this.container = container;
  }

  /**
   * Renders the back button, header, and the three game mode buttons.
   */
  render(): void {
    const modeButtons = GAME_MODE_OPTIONS.map(
      (mode) => `
        <button
          type="button"
          class="card mode-card mode-card--${mode.id}"
          data-mode="${mode.id}"
        >
          <span class="mode-icon">${mode.icon}</span>
          <div class="mode-info">
            <span class="mode-label">${mode.label}</span>
            <span class="mode-desc">${mode.description}</span>
          </div>
          <span class="mode-arrow">›</span>
        </button>
      `
    ).join("");

    this.container.innerHTML = `
      <section class="screen">
        <div class="subscreen-topbar">
          <button id="btn-back-home" class="btn-ghost" type="button">
            ← Volver
          </button>
        </div>

        <header class="screen-header">
          <h2 class="screen-title">Modo de Juego</h2>
          <p class="screen-subtitle">Elige cómo quieren jugar esta partida.</p>
        </header>

        <div id="mode-list" class="mode-list">
          ${modeButtons}
        </div>

        <p id="mode-error" class="error-text" hidden></p>
      </section>
    `;

    this.backBtn = this.container.querySelector<HTMLButtonElement>("#btn-back-home");
    this.modeListEl = this.container.querySelector<HTMLElement>("#mode-list");
    this.errorEl = this.container.querySelector<HTMLElement>("#mode-error");
  }

  /**
   * Registers a handler when the user clicks one of the game mode buttons.
   */
  onSelectMode(handler: (mode: GameMode) => void): void {
    this.modeListEl?.addEventListener("click", (event) => {
      const target = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-mode]");
      if (!target) return;

      const mode = target.dataset.mode as GameMode | undefined;
      if (!mode) return;

      handler(mode);
    });
  }

  /**
   * Registers a handler when the user clicks the Back button.
   */
  onBackClick(handler: () => void): void {
    this.backBtn?.addEventListener("click", handler);
  }

  /**
   * Displays a message on the mode selection screen.
   */
  showError(message: string): void {
    if (!this.errorEl) return;
    this.errorEl.textContent = message;
    this.errorEl.hidden = false;
  }
}
