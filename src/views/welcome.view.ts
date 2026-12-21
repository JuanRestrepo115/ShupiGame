/**
 * View responsible for rendering the initial Welcome screen.
 * Contains no business or navigation logic.
 */
export class WelcomeView {
  private container: HTMLElement;
  private startButton: HTMLButtonElement | null = null;

  constructor(container: HTMLElement) {
    this.container = container;
  }

  /**
   * Renders the logo placeholder, app title, and Start button.
   */
  render(): void {
    this.container.innerHTML = `
      <section class="welcome-screen">
        <div class="welcome-hero">
          <div class="logo-placeholder" aria-label="Futuro logo de Shupi Duel">
            <span class="logo-emoji">⚔️</span>
            <span class="logo-hint">LOGO</span>
          </div>
          <h1 class="app-title">Shupi Duel</h1>
          <p class="app-subtitle">Retos Físicos 1v1 y Apuestas en Pool</p>
        </div>

        <div class="welcome-actions">
          <button id="btn-start" class="btn-primary" type="button">
            Comenzar
          </button>
        </div>
      </section>
    `;

    this.startButton = this.container.querySelector<HTMLButtonElement>("#btn-start");
  }

  /**
   * Registers a click handler for the Start button.
   */
  onStartClick(handler: () => void): void {
    this.startButton?.addEventListener("click", handler);
  }
}
