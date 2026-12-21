/**
 * Represents a competitor/player inside a Shupi Duel room.
 */
export interface Player {
  id: string;
  icon: string;
  name: string;
  chips: number;
  wins: number;
  losses: number;
}

/**
 * Creates a new player with default starting values.
 */
export function createPlayer(
  id: string,
  name: string,
  icon = "🥊",
  initialChips = 0
): Player {
  return {
    id,
    icon,
    name,
    chips: initialChips,
    wins: 0,
    losses: 0,
  };
}
