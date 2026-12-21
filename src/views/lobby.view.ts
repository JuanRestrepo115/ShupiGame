import type { Room } from "../models";

/**
 * View displaying the active room lobby, room code, and connected players.
 */
export class LobbyView {
  private container: HTMLElement;
  private leaveBtn: HTMLButtonElement | null = null;
  private copyBtn: HTMLButtonElement | null = null;
  private startDuelBtn: HTMLButtonElement | null = null;

  constructor(container: HTMLElement) {
    this.container = container;
  }

  /**
   * Renders the room lobby for either the host or a joined player.
   */
  render(room: Room, currentPlayerId: string): void {
    const isHost = room.hostId === currentPlayerId;

    const playerItems = room.players
      .map((p) => {
        const isRoomHost = p.id === room.hostId;
        const isMe = p.id === currentPlayerId;
        return `
          <li class="lobby-player-item">
            <span class="lobby-player-icon">${p.icon}</span>
            <span class="lobby-player-name">${this.escapeHtml(p.name)}</span>
            ${isRoomHost ? '<span class="badge badge-host">Anfitrión</span>' : ""}
            ${isMe ? '<span class="badge badge-you">Tú</span>' : ""}
          </li>
        `;
      })
      .join("");

    this.container.innerHTML = `
      <section class="screen">
        <div class="subscreen-topbar">
          <button id="btn-leave-room" class="btn-ghost" type="button">
            ← Salir de Sala
          </button>
          <span class="mode-pill">🎯 Modo Normal</span>
        </div>

        <div class="card room-code-card">
          <span class="room-code-label">Código de Sala</span>
          <div class="room-code-row">
            <strong class="room-code-value">${room.code}</strong>
            <button id="btn-copy-code" class="btn-ghost" type="button">
              Copiar
            </button>
          </div>
          <p class="room-address-hint">IP local: ${room.hostAddress}</p>
        </div>

        <div class="card lobby-players-card">
          <div class="lobby-players-header">
            <h3>Competidores (${room.players.length})</h3>
            <span class="live-dot">● En línea</span>
          </div>
          <ul class="lobby-player-list">
            ${playerItems}
          </ul>
        </div>

        ${
          isHost
            ? `<button id="btn-start-duel" class="btn-primary" type="button" ${
                room.players.length < 2 ? "disabled" : ""
              }>
                ${
                  room.players.length < 2
                    ? "Esperando más jugadores..."
                    : "Iniciar Partida"
                }
              </button>`
            : `<p class="waiting-hint">Esperando a que el anfitrión inicie la partida...</p>`
        }
      </section>
    `;

    this.leaveBtn = this.container.querySelector<HTMLButtonElement>("#btn-leave-room");
    this.copyBtn = this.container.querySelector<HTMLButtonElement>("#btn-copy-code");
    this.startDuelBtn = this.container.querySelector<HTMLButtonElement>("#btn-start-duel");

    this.copyBtn?.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(room.code);
        if (this.copyBtn) {
          this.copyBtn.textContent = "¡Copiado!";
          setTimeout(() => {
            if (this.copyBtn) this.copyBtn.textContent = "Copiar";
          }, 1500);
        }
      } catch {
        // Clipboard permission might be unavailable in some contexts.
      }
    });
  }

  /**
   * Registers a handler when the user clicks Leave Room.
   */
  onLeaveClick(handler: () => void): void {
    this.leaveBtn?.addEventListener("click", handler);
  }

  /**
   * Registers a handler when the host clicks Start Match.
   */
  onStartMatchClick(handler: () => void): void {
    this.startDuelBtn?.addEventListener("click", handler);
  }

  private escapeHtml(value: string): string {
    const div = document.createElement("div");
    div.textContent = value;
    return div.innerHTML;
  }
}
