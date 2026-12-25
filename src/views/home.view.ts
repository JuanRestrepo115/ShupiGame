import type { Player } from "../models";

/**
 * View shown to a returning player with Create Match, Join Match, and a slide-out sidebar.
 */
export class HomeView {
  private container: HTMLElement;
  private createBtn: HTMLButtonElement | null = null;
  private joinForm: HTMLFormElement | null = null;
  private joinQrBtn: HTMLButtonElement | null = null;
  private codeInput: HTMLInputElement | null = null;
  private switchBtn: HTMLButtonElement | null = null;
  private menuBtn: HTMLButtonElement | null = null;
  private sidebar: HTMLElement | null = null;
  private backdrop: HTMLElement | null = null;
  private closeSidebarBtn: HTMLButtonElement | null = null;
  private settingsBtn: HTMLButtonElement | null = null;
  private errorEl: HTMLElement | null = null;

  constructor(container: HTMLElement) {
    this.container = container;
  }

  /**
   * Renders the player's profile summary, match actions, and navigation sidebar.
   */
  render(player: Player): void {
    this.container.innerHTML = `
      <section class="screen home-screen">
        <div class="home-topbar">
          <span class="brand-badge">Shupi Duel</span>
          <button
            id="btn-menu"
            class="btn-menu-icon"
            type="button"
            aria-label="Abrir menú"
          >
            ☰
          </button>
        </div>

        <header class="player-banner card">
          <div class="player-avatar">${player.icon}</div>
          <div class="player-meta">
            <h2 class="player-name">${this.escapeHtml(player.name)}</h2>
            <p class="player-stats">Competidor listo</p>
          </div>
          <button id="btn-switch-profile" class="btn-ghost" type="button" title="Cambiar competidor">
            Editar
          </button>
        </header>

        <div class="home-actions">
          <div class="card action-card">
            <h3 class="action-title">Crear Partida</h3>
            <p class="action-desc">Abre una sala local por Wi-Fi e invita a tus amigos.</p>
            <button id="btn-create-match" class="btn-primary" type="button">
              Crear Partida
            </button>
          </div>

          <form id="join-form" class="card action-card" novalidate>
            <h3 class="action-title">Unirse a una Partida</h3>
            <p class="action-desc">Ingresa el código de sala que compartió el líder.</p>
            <input
              id="room-code"
              class="text-input code-input"
              type="text"
              maxlength="128"
              placeholder="Pega el código de sala"
              autocomplete="off"
              required
            />
            <p id="home-error" class="error-text" hidden></p>
            <button type="submit" class="btn-secondary">
              Unirse a Partida
            </button>
            <button id="btn-join-qr" class="btn-ghost btn-qr" type="button">
              📷 Unirse a partida con QR
            </button>
          </form>
        </div>

        <div id="sidebar-backdrop" class="sidebar-backdrop" hidden></div>
        <aside id="home-sidebar" class="sidebar" aria-label="Menú lateral" hidden>
          <div class="sidebar-header">
            <span class="sidebar-title">Menú</span>
            <button id="btn-close-sidebar" class="btn-ghost" type="button" aria-label="Cerrar menú">
              ✕
            </button>
          </div>
          <nav class="sidebar-nav">
            <button id="btn-settings" class="sidebar-item" type="button">
              ⚙️ Configuración
            </button>
          </nav>
        </aside>
      </section>
    `;

    this.createBtn = this.container.querySelector<HTMLButtonElement>("#btn-create-match");
    this.joinForm = this.container.querySelector<HTMLFormElement>("#join-form");
    this.joinQrBtn = this.container.querySelector<HTMLButtonElement>("#btn-join-qr");
    this.codeInput = this.container.querySelector<HTMLInputElement>("#room-code");
    this.switchBtn = this.container.querySelector<HTMLButtonElement>("#btn-switch-profile");
    this.menuBtn = this.container.querySelector<HTMLButtonElement>("#btn-menu");
    this.sidebar = this.container.querySelector<HTMLElement>("#home-sidebar");
    this.backdrop = this.container.querySelector<HTMLElement>("#sidebar-backdrop");
    this.closeSidebarBtn = this.container.querySelector<HTMLButtonElement>("#btn-close-sidebar");
    this.settingsBtn = this.container.querySelector<HTMLButtonElement>("#btn-settings");
    this.errorEl = this.container.querySelector<HTMLElement>("#home-error");

    this.menuBtn?.addEventListener("click", () => this.setSidebarOpen(true));
    this.closeSidebarBtn?.addEventListener("click", () => this.setSidebarOpen(false));
    this.backdrop?.addEventListener("click", () => this.setSidebarOpen(false));
  }

  /**
   * Registers a handler when the user clicks Create Match.
   */
  onCreateMatch(handler: () => void): void {
    this.createBtn?.addEventListener("click", handler);
  }

  /**
   * Registers a handler when the user submits a room code to join.
   */
  onJoinMatch(handler: (code: string) => void): void {
    this.joinForm?.addEventListener("submit", (event) => {
      event.preventDefault();
      const code = this.codeInput?.value ?? "";
      handler(code);
    });
  }

  /**
   * Registers a handler when the user clicks Join Match with QR.
   */
  onJoinQrClick(handler: () => void): void {
    this.joinQrBtn?.addEventListener("click", handler);
  }

  /**
   * Registers a handler to reset/switch the current competitor profile.
   */
  onSwitchProfile(handler: () => void): void {
    this.switchBtn?.addEventListener("click", handler);
  }

  /**
   * Registers a handler when the user clicks Settings inside the sidebar.
   */
  onOpenSettings(handler: () => void): void {
    this.settingsBtn?.addEventListener("click", () => {
      this.setSidebarOpen(false);
      handler();
    });
  }

  /**
   * Displays a validation or connection error on the join form.
   */
  showError(message: string): void {
    if (!this.errorEl) return;
    this.errorEl.textContent = message;
    this.errorEl.hidden = false;
  }

  private setSidebarOpen(open: boolean): void {
    if (!this.sidebar || !this.backdrop) return;
    this.sidebar.hidden = !open;
    this.backdrop.hidden = !open;
  }

  private escapeHtml(value: string): string {
    const div = document.createElement("div");
    div.textContent = value;
    return div.innerHTML;
  }
}
