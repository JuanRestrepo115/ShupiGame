import {
  createChallenge,
  createDuel,
  generateMathProblem,
  generateMemorySequence,
  INITIAL_MATCH_CHIPS,
  MATH_DUEL_STAKE,
  MEMORY_REVEAL_SECONDS,
  pickRandomChallenge,
  resolveDuelPayouts,
  scoreMemorySequence,
  type ChallengeKind,
  type Duel,
  type MathProblem,
  type Player,
  type Room,
} from "../models";
import { MatchView } from "../views/match.view";

/**
 * Presenter driving the match loop across Normal-mode challenges:
 * `math_duel`, `memory_numbers`, and `stare_contest`.
 */
export class MatchPresenter {
  private view: MatchView;
  private players: Player[];
  private currentPlayerId: string;
  private hostId: string;
  private onLeave: () => void;

  private round = 0;
  private challengeKind: ChallengeKind = "math_duel";
  private duel!: Duel;
  private problem!: MathProblem;
  private memorySequence = "";
  private memorySecondsLeft = 0;
  private stopwatchSeconds = 0;
  private stopwatchRunning = false;
  private outcomeReason: string | null = null;
  private botTimer: number | null = null;
  private memoryTimer: number | null = null;
  private stopwatchTimer: number | null = null;

  constructor(
    view: MatchView,
    room: Room,
    currentPlayerId: string,
    onLeave: () => void
  ) {
    this.view = view;
    this.currentPlayerId = currentPlayerId;
    this.hostId = room.hostId;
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
    this.clearAllTimers();
    this.round += 1;
    this.outcomeReason = null;
    this.stopwatchSeconds = 0;
    this.stopwatchRunning = false;

    // Pick two distinct random duelists for each round.
    const shuffled = [...this.players].sort(() => Math.random() - 0.5);
    const playerA = shuffled[0];
    const playerB = shuffled[1] ?? shuffled[0];

    this.challengeKind = pickRandomChallenge();
    const stake = Math.min(MATH_DUEL_STAKE, playerA.chips, playerB.chips);

    const challenge =
      this.challengeKind === "math_duel"
        ? createChallenge(
            "math_duel",
            "Operación Matemática",
            "Resuelve primero y correctamente la operación aritmética.",
            stake,
            "🧮"
          )
        : this.challengeKind === "memory_numbers"
        ? createChallenge(
            "memory_numbers",
            "Recordar los Números",
            "Memoriza 12 dígitos en 10 segundos y reprodúcelos en orden exacto.",
            stake,
            "🧠"
          )
        : createChallenge(
            "stare_contest",
            "Desafío de Miradas",
            "El primero que parpadee pierde. El líder decide al ganador.",
            stake,
            "👀"
          );

    this.players = this.players.map((p) =>
      p.id === playerA.id || p.id === playerB.id
        ? { ...p, chips: Math.max(0, p.chips - challenge.chips) }
        : p
    );

    this.problem = generateMathProblem();
    this.memorySequence = generateMemorySequence();
    this.memorySecondsLeft = this.challengeKind === "memory_numbers" ? MEMORY_REVEAL_SECONDS : 0;
    this.duel = createDuel(`duel-${this.round}`, challenge, playerA.id, playerB.id);
    this.renderAndBind();
  }

  private renderAndBind(): void {
    this.view.render({
      round: this.round,
      challengeKind: this.challengeKind,
      players: this.players,
      duel: this.duel,
      problem: this.problem,
      memorySequence: this.memorySequence,
      memorySecondsLeft: this.memorySecondsLeft,
      stopwatchSeconds: this.stopwatchSeconds,
      stopwatchRunning: this.stopwatchRunning,
      currentPlayerId: this.currentPlayerId,
      isLeader: this.currentPlayerId === this.hostId,
      outcomeReason: this.outcomeReason,
    });

    this.view.onLeaveClick(() => {
      this.clearAllTimers();
      this.onLeave();
    });

    this.view.onPlaceBet((pickedPlayerId, amount) => {
      this.handlePlaceBet(pickedPlayerId, amount);
    });

    this.view.onStartDuelClick(() => {
      this.duel = { ...this.duel, status: "inProgress" };
      this.renderAndBind();
      if (this.challengeKind === "math_duel") {
        this.scheduleBotMathTurn();
      } else if (this.challengeKind === "memory_numbers") {
        this.startMemoryCountdown();
      }
    });

    this.view.onSubmitAnswer((answer) => {
      this.handleMathAnswer(this.currentPlayerId, answer);
    });

    this.view.onSubmitMemory((attempt) => {
      this.handleMemorySubmit(attempt);
    });

    this.view.onLeaderPickWinner((side) => {
      const winnerId = side === "a" ? this.duel.playerAId : this.duel.playerBId;
      const winner = this.players.find((p) => p.id === winnerId);
      this.finishDuel(
        winnerId,
        `El líder declaró ganador a ${winner ? winner.name : "el duelista"}.`
      );
    });

    this.view.onStopwatchToggle(() => {
      if (this.stopwatchRunning) {
        this.stopStopwatch();
      } else {
        this.startStopwatch();
      }
      this.renderAndBind();
    });

    this.view.onStopwatchReset(() => {
      this.stopStopwatch();
      this.stopwatchSeconds = 0;
      this.renderAndBind();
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

  private startMemoryCountdown(): void {
    this.memorySecondsLeft = MEMORY_REVEAL_SECONDS;
    this.memoryTimer = window.setInterval(() => {
      this.memorySecondsLeft -= 1;
      if (this.memorySecondsLeft <= 0) {
        this.memorySecondsLeft = 0;
        if (this.memoryTimer !== null) {
          window.clearInterval(this.memoryTimer);
          this.memoryTimer = null;
        }
      }
      this.renderAndBind();
    }, 1000);
  }

  private handleMemorySubmit(attempt: string): void {
    if (this.duel.status !== "inProgress") return;
    const myScore = scoreMemorySequence(this.memorySequence, attempt);
    const opponentId =
      this.currentPlayerId === this.duel.playerAId
        ? this.duel.playerBId
        : this.duel.playerAId;
    const opponentScore = Math.floor(Math.random() * 9) + 2;

    const winnerId = myScore >= opponentScore ? this.currentPlayerId : opponentId;
    this.finishDuel(
      winnerId,
      `Exactos por posición — Tú: ${myScore}/12 vs Rival: ${opponentScore}/12.`
    );
  }

  private scheduleBotMathTurn(): void {
    const isBotPlaying =
      this.duel.playerAId.startsWith("bot-") || this.duel.playerBId.startsWith("bot-");
    if (!isBotPlaying || this.duel.status !== "inProgress") return;

    const botId = this.duel.playerAId.startsWith("bot-")
      ? this.duel.playerAId
      : this.duel.playerBId;

    const delayMs = 4000 + Math.floor(Math.random() * 4000);
    this.botTimer = window.setTimeout(() => {
      if (this.duel.status !== "inProgress") return;
      const botIsCorrect = Math.random() < 0.7;
      const botAnswer = botIsCorrect
        ? this.problem.answer
        : this.problem.answer + (Math.random() < 0.5 ? 1 : -1);
      this.handleMathAnswer(botId, botAnswer);
    }, delayMs);
  }

  private handleMathAnswer(playerId: string, answer: number): void {
    if (this.duel.status !== "inProgress") return;

    const opponentId =
      playerId === this.duel.playerAId
        ? this.duel.playerBId
        : this.duel.playerAId;
    const actor = this.players.find((p) => p.id === playerId);
    const actorName = actor ? actor.name : "Jugador";

    if (answer === this.problem.answer) {
      this.finishDuel(
        playerId,
        `${actorName} respondió correctamente primero (${answer}).`
      );
    } else {
      this.finishDuel(
        opponentId,
        `${actorName} falló (${answer}) y quedó eliminado de la ronda.`
      );
    }
  }

  private finishDuel(winnerId: string, reason: string): void {
    this.clearAllTimers();
    this.outcomeReason = reason;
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

  private startStopwatch(): void {
    this.stopwatchRunning = true;
    this.stopwatchTimer = window.setInterval(() => {
      this.stopwatchSeconds += 1;
      this.renderAndBind();
    }, 1000);
  }

  private stopStopwatch(): void {
    this.stopwatchRunning = false;
    if (this.stopwatchTimer !== null) {
      window.clearInterval(this.stopwatchTimer);
      this.stopwatchTimer = null;
    }
  }

  private clearAllTimers(): void {
    if (this.botTimer !== null) {
      window.clearTimeout(this.botTimer);
      this.botTimer = null;
    }
    if (this.memoryTimer !== null) {
      window.clearInterval(this.memoryTimer);
      this.memoryTimer = null;
    }
    this.stopStopwatch();
  }
}
