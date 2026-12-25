import {
  createChallenge,
  createDuel,
  generateMathProblem,
  INITIAL_MATCH_CHIPS,
  MATH_DUEL_STAKE,
  resolveDuelPayouts,
  type Duel,
  type MathProblem,
  type Player,
  type Room,
} from "../models";
import { MatchView } from "../views/match.view";

/**
 * Presenter driving the match loop: betting phase, math_duel challenge, and payouts.
 */
export class MatchPresenter {
  private view: MatchView;
  private players: Player[];
  private currentPlayerId: string;
  private onLeave: () => void;

  private round = 0;
  private duel!: Duel;
  private problem!: MathProblem;
  private outcomeReason: string | null = null;
  private botTimer: number | null = null;

  constructor(
    view: MatchView,
    room: Room,
    currentPlayerId: string,
    onLeave: () => void
  ) {
    this.view = view;
    this.currentPlayerId = currentPlayerId;
    this.onLeave = onLeave;

    // Every player starts a match with 10 base coins.
    this.players = room.players.map((p) => ({
      ...p,
      chips: INITIAL_MATCH_CHIPS,
      wins: 0,
      losses: 0,
    }));
  }

  /**
   * Starts the first round of the match.
   */
  init(): void {
    this.startNewRound();
  }

  private startNewRound(): void {
    this.clearBotTimer();
    this.round += 1;
    this.outcomeReason = null;

    // Pick two distinct random duelists for each round.
    const shuffled = [...this.players].sort(() => Math.random() - 0.5);
    const playerA = shuffled[0];
    const playerB = shuffled[1] ?? shuffled[0];

    const challenge = createChallenge(
      "math_duel",
      "Operación Matemática",
      "Resuelve primero y correctamente la operación aritmética.",
      Math.min(MATH_DUEL_STAKE, playerA.chips, playerB.chips),
      "🧮"
    );

    // Deduct each duelist's base stake when starting the round.
    this.players = this.players.map((p) =>
      p.id === playerA.id || p.id === playerB.id
        ? { ...p, chips: Math.max(0, p.chips - challenge.chips) }
        : p
    );

    this.problem = generateMathProblem();
    this.duel = createDuel(`duel-${this.round}`, challenge, playerA.id, playerB.id);
    this.renderAndBind();
  }

  private renderAndBind(): void {
    this.view.render({
      round: this.round,
      players: this.players,
      duel: this.duel,
      problem: this.problem,
      currentPlayerId: this.currentPlayerId,
      outcomeReason: this.outcomeReason,
    });

    this.view.onLeaveClick(() => {
      this.clearBotTimer();
      this.onLeave();
    });

    this.view.onPlaceBet((pickedPlayerId, amount) => {
      this.handlePlaceBet(pickedPlayerId, amount);
    });

    this.view.onStartDuelClick(() => {
      this.duel = { ...this.duel, status: "inProgress" };
      this.renderAndBind();
      this.scheduleBotTurn();
    });

    this.view.onSubmitAnswer((answer) => {
      this.handleAnswer(this.currentPlayerId, answer);
    });

    this.view.onNextRoundClick(() => {
      this.startNewRound();
    });
  }

  private handlePlaceBet(pickedPlayerId: string, amount: number): void {
    const bettor = this.players.find((p) => p.id === this.currentPlayerId);
    if (!bettor) return;

    if (!Number.isInteger(amount) || amount < 1 || amount > bettor.chips) {
      this.view.showError(`Ingresa una apuesta entre 1 y ${bettor.chips} monedas.`);
      return;
    }

    this.players = this.players.map((p) =>
      p.id === bettor.id ? { ...p, chips: p.chips - amount } : p
    );

    this.duel = {
      ...this.duel,
      bets: [
        ...this.duel.bets,
        {
          id: `bet-${Date.now()}`,
          bettorId: bettor.id,
          pickedPlayerId,
          amount,
        },
      ],
    };

    this.renderAndBind();
  }

  private scheduleBotTurn(): void {
    const botId = "bot-test";
    const isBotPlaying =
      this.duel.playerAId === botId || this.duel.playerBId === botId;
    if (!isBotPlaying || this.duel.status !== "inProgress") return;

    const delayMs = 4000 + Math.floor(Math.random() * 4000);
    this.botTimer = window.setTimeout(() => {
      if (this.duel.status !== "inProgress") return;
      const botIsCorrect = Math.random() < 0.7;
      const botAnswer = botIsCorrect
        ? this.problem.answer
        : this.problem.answer + (Math.random() < 0.5 ? 1 : -1);
      this.handleAnswer(botId, botAnswer);
    }, delayMs);
  }

  private handleAnswer(playerId: string, answer: number): void {
    if (this.duel.status !== "inProgress") return;
    this.clearBotTimer();

    const opponentId =
      playerId === this.duel.playerAId
        ? this.duel.playerBId
        : this.duel.playerAId;

    const actor = this.players.find((p) => p.id === playerId);
    const actorName = actor ? actor.name : "Jugador";

    let winnerId: string;
    if (answer === this.problem.answer) {
      winnerId = playerId;
      this.outcomeReason = `${actorName} respondió correctamente primero (${answer}).`;
    } else {
      winnerId = opponentId;
      this.outcomeReason = `${actorName} falló (${answer}) y quedó eliminado de la ronda.`;
    }

    this.players = resolveDuelPayouts(
      this.players,
      this.duel.playerAId,
      this.duel.playerBId,
      winnerId,
      this.duel.challenge.chips,
      this.duel.bets
    );

    this.duel = {
      ...this.duel,
      status: "finished",
      winnerId,
    };

    this.renderAndBind();
  }

  private clearBotTimer(): void {
    if (this.botTimer !== null) {
      window.clearTimeout(this.botTimer);
      this.botTimer = null;
    }
  }
}
