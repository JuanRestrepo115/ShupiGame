import type { Bet } from "./bet.model";
import type { Challenge } from "./challenge.model";

/**
 * Possible states of a 1v1 duel.
 */
export type DuelStatus = "betting" | "inProgress" | "finished";

/**
 * Represents a 1v1 duel between two competitors on a physical challenge,
 * along with the spectator betting pool.
 */
export interface Duel {
  id: string;
  challenge: Challenge;
  playerAId: string;
  playerBId: string;
  status: DuelStatus;
  bets: Bet[];
  winnerId: string | null;
}

/**
 * Creates a new duel in the betting phase.
 */
export function createDuel(
  id: string,
  challenge: Challenge,
  playerAId: string,
  playerBId: string
): Duel {
  return {
    id,
    challenge,
    playerAId,
    playerBId,
    status: "betting",
    bets: [],
    winnerId: null,
  };
}
