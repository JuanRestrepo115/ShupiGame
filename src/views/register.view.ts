const AVAILABLE_ICONS = ["🥊", "🔥", "⚡", "🦁", "👑", "🎯", "🐺", "🚀"];

/**
 * View for creating a new local competitor (optional icon + name, no password).
 */
export class RegisterView {
  private container: HTMLElement;
  private selectedIcon = AVAILABLE_ICONS[0];
  private form: HTMLFormElement | null = null;
  private nameInput: HTMLInputElement | null = null;
  private errorEl: HTMLElement | null = null;

  constructor(container: HTMLElement) {
    this.container = container;
  }

  /**
   * Renders the competitor registration screen.
   */
  render(): void {
    const iconButtons = AVAILABLE_ICONS.map(
      (icon, index) => `
        <button
          type="button"
          class="icon-option ${index === 0 ? "is-selected" : ""}"
          data-icon="${icon}"
          aria-label="Seleccionar ícono ${icon}"
        >
          ${icon}
        </button>
      `
    ).join("");

    this.container.innerHTML = `
      <section class="screen">
        <header class="screen-header">
          <h2 class="screen-title">Crear Competidor</h2>
          <p class="screen-subtitle">Elige un ícono opcional y escribe tu nombre para jugar.</p>
        </header>

        <form id="register-form" class="card form-card" novalidate>
          <div class="field-group">
            <label class="field-label">Ícono <span class="optional-tag">(opcional)</span></label>
            <div class="icon-grid" id="icon-grid">
              ${iconButtons}
            </div>
          </div>

          <div class="field-group">
            <label class="field-label" for="player-name">Tu Nombre</label>
            <input
              id="player-name"
              class="text-input"
              type="text"
              maxlength="20"
              placeholder="Ej. Juan"
              autocomplete="off"
              required
            />
          </div>

          <p id="register-error" class="error-text" hidden></p>

          <button type="submit" class="btn-primary">
            Guardar y Continuar
          </button>
        </form>
      </section>
    `;

    this.form = this.container.querySelector<HTMLFormElement>("#register-form");
    this.nameInput = this.container.querySelector<HTMLInputElement>("#player-name");
    this.errorEl = this.container.querySelector<HTMLElement>("#register-error");

    const iconGrid = this.container.querySelector<HTMLElement>("#icon-grid");
    iconGrid?.addEventListener("click", (event) => {
      const target = (event.target as HTMLElement).closest<HTMLButtonElement>(".icon-option");
      if (!target) return;

      const icon = target.dataset.icon;
      if (!icon) return;

      this.selectedIcon = icon;
      this.container.querySelectorAll(".icon-option").forEach((btn) => {
        btn.classList.toggle("is-selected", btn === target);
      });
    });
  }

  /**
   * Registers a submit handler receiving the entered name and selected icon.
   */
  onSubmit(handler: (name: string, icon: string) => void): void {
    this.form?.addEventListener("submit", (event) => {
      event.preventDefault();
      const name = this.nameInput?.value ?? "";
      handler(name, this.selectedIcon);
    });
  }

  /**
   * Displays a validation error message to the user.
   */
  showError(message: string): void {
    if (!this.errorEl) return;
    this.errorEl.textContent = message;
    this.errorEl.hidden = false;
  }
}
