import {
  calculatePoolSummary,
  type ChallengeKind,
  type Duel,
  type MathProblem,
  type Player,
} from "../models";

export interface MatchViewState {
  round: number;
  challengeKind: ChallengeKind;
  players: Player[];
  duel: Duel;
  problem: MathProblem;
  memorySequence: string;
  memorySecondsLeft: number;
  stopwatchSeconds: number;
  stopwatchRunning: boolean;
  currentPlayerId: string;
  isLeader: boolean;
  outcomeReason: string | null;
}

/**
 * View responsible for rendering the active match:
 * betting phase, math_duel, memory_numbers, stare_contest, and results.
 */
export class MatchView {
  private container: HTMLElement;
  private startDuelBtn: HTMLButtonElement | null = null;
  private leaveBtn: HTMLButtonElement | null = null;
  private nextRoundBtn: HTMLButtonElement | null = null;
  private betForm: HTMLFormElement | null = null;
  private answerForm: HTMLFormElement | null = null;
  private answerInput: HTMLInputElement | null = null;
  private memoryForm: HTMLFormElement | null = null;
  private memoryInput: HTMLInputElement | null = null;
  private winnerABtn: HTMLButtonElement | null = null;
  private winnerBBtn: HTMLButtonElement | null = null;
  private stopwatchToggleBtn: HTMLButtonElement | null = null;
  private stopwatchResetBtn: HTMLButtonElement | null = null;
  private errorEl: HTMLElement | null = null;

  constructor(container: HTMLElement) {
    this.container = container;
  }

  /**
   * Renders the current match phase (betting, inProgress, or finished).
   */
  render(state: MatchViewState): void {
    const {
      duel,
      players,
      round,
      challengeKind,
      problem,
      memorySequence,
      memorySecondsLeft,
      stopwatchSeconds,
      stopwatchRunning,
      currentPlayerId,
      isLeader,
      outcomeReason,
    } = state;
    const playerA = players.find((p) => p.id === duel.playerAId);
    const playerB = players.find((p) => p.id === duel.playerBId);
    if (!playerA || !playerB) return;

    const pool = calculatePoolSummary(duel.bets, playerA.id, playerB.id);
    const isDuelist = currentPlayerId === playerA.id || currentPlayerId === playerB.id;
    const currentPlayer = players.find((p) => p.id === currentPlayerId);
    const hasAlreadyBet = duel.bets.some((b) => b.bettorId === currentPlayerId);
    const duelPot = duel.challenge.chips * 2;

    const myBalanceHtml = currentPlayer
      ? `
          <div class="score-chip">
            <span>${currentPlayer.icon}</span>
            <span class="score-name">Tus monedas</span>
            <span class="score-coins">🪙 ${currentPlayer.chips}</span>
          </div>
        `
      : "";

    let phaseHtml = "";

    if (duel.status === "betting") {
      phaseHtml = `
        <div class="card pool-card">
          <div class="pool-row">
            <span>Reto de esta ronda</span>
            <strong>${duel.challenge.icon} ${this.escapeHtml(duel.challenge.name)}</strong>
          </div>
          <div class="pool-row">
            <span>Bote del duelo (P_A vs P_B)</span>
            <strong>🪙 ${duelPot}</strong>
          </div>
          <div class="pool-row">
            <span>Pool del público (P_rest)</span>
            <strong>🪙 ${pool.totalPool}</strong>
          </div>
          <div class="pool-odds">
            <span>${playerA.icon} ${this.escapeHtml(playerA.name)}: 🪙 ${pool.totalOnA} (${pool.oddsA > 0 ? `${pool.oddsA}x` : "—"})</span>
            <span>${playerB.icon} ${this.escapeHtml(playerB.name)}: 🪙 ${pool.totalOnB} (${pool.oddsB > 0 ? `${pool.oddsB}x` : "—"})</span>
          </div>
        </div>

        ${
          !isDuelist && !hasAlreadyBet && currentPlayer && currentPlayer.chips > 0
            ? `
              <form id="bet-form" class="card form-card" novalidate>
                <h4 class="action-title">Apostar en el Pool</h4>
                <div class="bet-picks">
                  <label class="bet-pick">
                    <input type="radio" name="pick" value="${playerA.id}" checked />
                    <span>${playerA.icon} ${this.escapeHtml(playerA.name)}</span>
                  </label>
                  <label class="bet-pick">
                    <input type="radio" name="pick" value="${playerB.id}" />
                    <span>${playerB.icon} ${this.escapeHtml(playerB.name)}</span>
                  </label>
                </div>
                <input
                  id="bet-amount"
                  class="text-input"
                  type="number"
                  min="1"
                  max="${currentPlayer.chips}"
                  value="1"
                />
                <p id="match-error" class="error-text" hidden></p>
                <button type="submit" class="btn-secondary">Confirmar Apuesta</button>
              </form>
            `
            : `<p class="waiting-hint">${
                isDuelist
                  ? `Participas en este duelo. Apuesta base: 🪙 ${duel.challenge.chips} c/u.`
                  : "Apuesta lista o sin monedas disponibles."
              }</p>`
        }

        <button id="btn-start-duel-now" class="btn-primary" type="button">
          ¡Iniciar Duelo!
        </button>
      `;
    } else if (duel.status === "inProgress") {
      if (challengeKind === "math_duel") {
        phaseHtml = `
          <div class="card math-card">
            <span class="room-code-label">Operación Matemática</span>
            <div class="math-expression">${problem.expression} = ?</div>
            ${
              isDuelist
                ? `
                  <form id="answer-form" class="answer-form" novalidate>
                    <input
                      id="math-answer"
                      class="text-input code-input"
                      type="number"
                      placeholder="Tu respuesta"
                      autocomplete="off"
                      required
                    />
                    <button type="submit" class="btn-primary">Enviar</button>
                  </form>
                  <p class="room-address-hint">Si fallas, quedas eliminado de la ronda.</p>
                `
                : `<p class="waiting-hint">Los duelistas están resolviendo la operación...</p>`
            }
          </div>
        `;
      } else if (challengeKind === "memory_numbers") {
        const isRevealing = memorySecondsLeft > 0;
        phaseHtml = `
          <div class="card math-card">
            <span class="room-code-label">Recordar los Números</span>
            ${
              isRevealing
                ? `
                  <div class="memory-grid">
                    ${[0, 4, 8]
                      .map(
                        (start) =>
                          `<div class="memory-row">${memorySequence
                            .slice(start, start + 4)
                            .split("")
                            .join(" ")}</div>`
                      )
                      .join("")}
                  </div>
                  <p class="waiting-hint">Memoriza los 12 dígitos · Se ocultará en <strong>${memorySecondsLeft}s</strong></p>
                `
                : isDuelist
                ? `
                  <p class="room-address-hint">Escribe los 12 dígitos en el orden exacto:</p>
                  <form id="memory-form" class="answer-form" novalidate>
                    <input
                      id="memory-answer"
                      class="text-input code-input"
                      type="text"
                      inputmode="numeric"
                      maxlength="12"
                      placeholder="12 dígitos..."
                      autocomplete="off"
                      required
                    />
                    <button type="submit" class="btn-primary">Enviar Secuencia</button>
                  </form>
                `
                : `<p class="waiting-hint">Los duelistas están escribiendo la secuencia...</p>`
            }
          </div>
        `;
      } else {
        phaseHtml = `
          <div class="card math-card">
            <span class="room-code-label">Desafío de Miradas</span>
            <p class="result-desc">P_A y P_B frente a frente sin parpadear. El primero en parpadear pierde.</p>
            <div class="math-expression">${this.formatTimer(stopwatchSeconds)}</div>
            <div class="stopwatch-actions">
              <button id="btn-stopwatch-toggle" class="btn-ghost" type="button">
                ${stopwatchRunning ? "Pausar" : "Iniciar reloj"}
              </button>
              <button id="btn-stopwatch-reset" class="btn-ghost" type="button">
                Reiniciar
              </button>
            </div>
            ${
              isLeader
                ? `
                  <div class="leader-pick-row">
                    <button id="btn-win-a" class="btn-primary" type="button">
                      Ganó ${playerA.icon} ${this.escapeHtml(playerA.name)}
                    </button>
                    <button id="btn-win-b" class="btn-secondary" type="button">
                      Ganó ${playerB.icon} ${this.escapeHtml(playerB.name)}
                    </button>
                  </div>
                `
                : `<p class="waiting-hint">Esperando a que el líder decida quién ganó...</p>`
            }
          </div>
        `;
      }
    } else {
      const winner = players.find((p) => p.id === duel.winnerId);
      phaseHtml = `
        <div class="card result-card">
          <div class="result-icon">🏆</div>
          <h3 class="result-title">
            ¡Ganó ${winner ? `${winner.icon} ${this.escapeHtml(winner.name)}` : "Nadie"}!
          </h3>
          <p class="result-desc">${this.escapeHtml(outcomeReason ?? "")}</p>
          ${
            challengeKind === "math_duel"
              ? `<p class="result-answer">Respuesta correcta: <strong>${problem.expression} = ${problem.answer}</strong></p>`
              : challengeKind === "memory_numbers"
              ? `<p class="result-answer">Secuencia objetivo: <strong>${memorySequence}</strong></p>`
              : ""
          }
          <p class="result-pot">Bote ganado: <strong>🪙 ${duelPot}</strong></p>
        </div>

        <button id="btn-next-round" class="btn-primary" type="button">
          Siguiente Ronda
        </button>
      `;
    }

    this.container.innerHTML = `
      <section class="screen">
        <div class="subscreen-topbar">
          <button id="btn-leave-match" class="btn-ghost" type="button">
            ← Salir
          </button>
          <span class="mode-pill">Ronda ${round} · ${challengeKind}</span>
        </div>

        <div class="scoreboard">
          ${myBalanceHtml}
        </div>

        <div class="card duel-vs-card">
          <div class="duelist">
            <span class="duelist-icon">${playerA.icon}</span>
            <span class="duelist-name">${this.escapeHtml(playerA.name)}</span>
            <span class="duelist-tag">P_A</span>
          </div>
          <span class="vs-label">VS</span>
          <div class="duelist">
            <span class="duelist-icon">${playerB.icon}</span>
            <span class="duelist-name">${this.escapeHtml(playerB.name)}</span>
            <span class="duelist-tag">P_B</span>
          </div>
        </div>

        ${phaseHtml}
      </section>
    `;

    this.leaveBtn = this.container.querySelector<HTMLButtonElement>("#btn-leave-match");
    this.startDuelBtn = this.container.querySelector<HTMLButtonElement>("#btn-start-duel-now");
    this.nextRoundBtn = this.container.querySelector<HTMLButtonElement>("#btn-next-round");
    this.betForm = this.container.querySelector<HTMLFormElement>("#bet-form");
    this.answerForm = this.container.querySelector<HTMLFormElement>("#answer-form");
    this.answerInput = this.container.querySelector<HTMLInputElement>("#math-answer");
    this.memoryForm = this.container.querySelector<HTMLFormElement>("#memory-form");
    this.memoryInput = this.container.querySelector<HTMLInputElement>("#memory-answer");
    this.winnerABtn = this.container.querySelector<HTMLButtonElement>("#btn-win-a");
    this.winnerBBtn = this.container.querySelector<HTMLButtonElement>("#btn-win-b");
    this.stopwatchToggleBtn = this.container.querySelector<HTMLButtonElement>("#btn-stopwatch-toggle");
    this.stopwatchResetBtn = this.container.querySelector<HTMLButtonElement>("#btn-stopwatch-reset");
    this.errorEl = this.container.querySelector<HTMLElement>("#match-error");
  }

  onLeaveClick(handler: () => void): void {
    this.leaveBtn?.addEventListener("click", handler);
  }

  onStartDuelClick(handler: () => void): void {
    this.startDuelBtn?.addEventListener("click", handler);
  }

  onNextRoundClick(handler: () => void): void {
    this.nextRoundBtn?.addEventListener("click", handler);
  }

  onPlaceBet(handler: (pickedPlayerId: string, amount: number) => void): void {
    this.betForm?.addEventListener("submit", (event) => {
      event.preventDefault();
      const picked = this.betForm?.querySelector<HTMLInputElement>('input[name="pick"]:checked');
      const amountInput = this.betForm?.querySelector<HTMLInputElement>("#bet-amount");
      if (!picked || !amountInput) return;
      handler(picked.value, Number(amountInput.value));
    });
  }

  onSubmitAnswer(handler: (value: number) => void): void {
    this.answerForm?.addEventListener("submit", (event) => {
      event.preventDefault();
      const raw = this.answerInput?.value.trim() ?? "";
      if (raw.length === 0) return;
      handler(Number(raw));
    });
  }

  onSubmitMemory(handler: (sequence: string) => void): void {
    this.memoryForm?.addEventListener("submit", (event) => {
      event.preventDefault();
      const raw = this.memoryInput?.value.trim() ?? "";
      if (raw.length === 0) return;
      handler(raw);
    });
  }

  onLeaderPickWinner(handler: (side: "a" | "b") => void): void {
    this.winnerABtn?.addEventListener("click", () => handler("a"));
    this.winnerBBtn?.addEventListener("click", () => handler("b"));
  }

  onStopwatchToggle(handler: () => void): void {
    this.stopwatchToggleBtn?.addEventListener("click", handler);
  }

  onStopwatchReset(handler: () => void): void {
    this.stopwatchResetBtn?.addEventListener("click", handler);
  }

  showError(message: string): void {
    if (!this.errorEl) return;
    this.errorEl.textContent = message;
    this.errorEl.hidden = false;
  }

  private formatTimer(seconds: number): string {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  private escapeHtml(value: string): string {
    const div = document.createElement("div");
    div.textContent = value;
    return div.innerHTML;
  }
}
