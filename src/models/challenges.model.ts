/**
 * Supported challenge identifiers for the Normal game mode.
 */
export type ChallengeKind = "math_duel" | "memory_numbers" | "stare_contest";

export const MEMORY_SEQUENCE_LENGTH = 12;
export const MEMORY_REVEAL_SECONDS = 10;

/**
 * Generates a 12-digit random sequence (0-9) for `memory_numbers`.
 */
export function generateMemorySequence(length = MEMORY_SEQUENCE_LENGTH): string {
  let seq = "";
  for (let i = 0; i < length; i += 1) {
    seq += String(Math.floor(Math.random() * 10));
  }
  return seq;
}

/**
 * Counts how many digits match the target sequence at the exact same position.
 */
export function scoreMemorySequence(target: string, attempt: string): number {
  const clean = attempt.replace(/\D/g, "");
  let matches = 0;
  const max = Math.min(target.length, clean.length);
  for (let i = 0; i < max; i += 1) {
    if (target[i] === clean[i]) {
      matches += 1;
    }
  }
  return matches;
}

/**
 * Picks one of the implemented Normal-mode challenges at random.
 */
export function pickRandomChallenge(): ChallengeKind {
  const pool: ChallengeKind[] = ["math_duel", "memory_numbers", "stare_contest"];
  return pool[Math.floor(Math.random() * pool.length)];
}
