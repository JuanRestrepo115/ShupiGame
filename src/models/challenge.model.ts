/**
 * Represents a 1v1 physical challenge in Shupi Duel.
 * `chips` is the base stake each of the two competitors puts up when starting.
 * Spectator pool bets are handled separately.
 */
export interface Challenge {
  id: string;
  icon: string;
  name: string;
  description: string;
  chips: number;
}

/**
 * Creates a new challenge with its core details.
 */
export function createChallenge(
  id: string,
  name: string,
  description: string,
  chips: number,
  icon = "🔥"
): Challenge {
  return {
    id,
    icon,
    name,
    description,
    chips,
  };
}
