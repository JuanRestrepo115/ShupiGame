/**
 * Represents an individual spectator bet inside a duel's betting pool.
 */
export interface Bet {
  id: string;
  bettorId: string;
  pickedPlayerId: string;
  amount: number;
}

/**
 * Computed summary of the betting pool for a 1v1 duel.
 */
export interface PoolSummary {
  totalPool: number;
  totalOnA: number;
  totalOnB: number;
  oddsA: number;
  oddsB: number;
}

/**
 * Calculates current pool totals and multipliers for both competitors.
 */
export function calculatePoolSummary(
  bets: Bet[],
  playerAId: string,
  playerBId: string
): PoolSummary {
  let totalOnA = 0;
  let totalOnB = 0;

  for (const bet of bets) {
    if (bet.pickedPlayerId === playerAId) {
      totalOnA += bet.amount;
    } else if (bet.pickedPlayerId === playerBId) {
      totalOnB += bet.amount;
    }
  }

  const totalPool = totalOnA + totalOnB;
  const oddsA = totalOnA > 0 ? Number((totalPool / totalOnA).toFixed(2)) : 0;
  const oddsB = totalOnB > 0 ? Number((totalPool / totalOnB).toFixed(2)) : 0;

  return {
    totalPool,
    totalOnA,
    totalOnB,
    oddsA,
    oddsB,
  };
}
