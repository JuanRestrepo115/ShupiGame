import type { Bet, Player } from "./index";

/** Starting coin balance given to every player at the start of a match. */
export const INITIAL_MATCH_CHIPS = 10;

/** Default base stake each duelist puts into the pot for math_duel. */
export const MATH_DUEL_STAKE = 2;

/**
 * Generated arithmetic problem for the `math_duel` challenge.
 */
export interface MathProblem {
  expression: string;
  answer: number;
}

/**
 * Generates a quick mental-math expression for a 1v1 duel.
 */
export function generateMathProblem(): MathProblem {
  const ops = ["+", "-", "×"] as const;
  const op = ops[Math.floor(Math.random() * ops.length)];

  if (op === "+") {
    const a = Math.floor(Math.random() * 25) + 5;
    const b = Math.floor(Math.random() * 25) + 5;
    return { expression: `${a} + ${b}`, answer: a + b };
  }

  if (op === "-") {
    const a = Math.floor(Math.random() * 30) + 15;
    const b = Math.floor(Math.random() * 14) + 1;
    return { expression: `${a} - ${b}`, answer: a - b };
  }

  const a = Math.floor(Math.random() * 11) + 2;
  const b = Math.floor(Math.random() * 9) + 2;
  return { expression: `${a} × ${b}`, answer: a * b };
}

/**
 * Applies duel stake payouts and spectator betting pool payouts to players.
 */
export function resolveDuelPayouts(
  players: Player[],
  playerAId: string,
  playerBId: string,
  winnerId: string,
  stake: number,
  bets: Bet[]
): Player[] {
  const loserId = winnerId === playerAId ? playerBId : playerAId;
  const duelPot = stake * 2;

  const totalPool = bets.reduce((sum, b) => sum + b.amount, 0);
  const winningBets = bets.filter((b) => b.pickedPlayerId === winnerId);
  const winningTotal = winningBets.reduce((sum, b) => sum + b.amount, 0);

  return players.map((p) => {
    let chips = p.chips;
    let wins = p.wins;
    let losses = p.losses;

    if (p.id === winnerId) {
      chips += duelPot;
      wins += 1;
    } else if (p.id === loserId) {
      losses += 1;
    }

    // Refund spectator pool if nobody bet on the winner; otherwise split proportionally.
    if (winningTotal === 0) {
      const refunded = bets
        .filter((b) => b.bettorId === p.id)
        .reduce((sum, b) => sum + b.amount, 0);
      chips += refunded;
    } else {
      const myWinningStake = winningBets
        .filter((b) => b.bettorId === p.id)
        .reduce((sum, b) => sum + b.amount, 0);
      if (myWinningStake > 0) {
        chips += Math.floor((myWinningStake / winningTotal) * totalPool);
      }
    }

    return { ...p, chips, wins, losses };
  });
}
