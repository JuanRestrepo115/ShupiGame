/**
 * Representa a un competidor/jugador dentro de una sala de Shupi Duel.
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
 * Crea un jugador nuevo con valores iniciales por defecto.
 */
export function createPlayer(
  id: string,
  name: string,
  icon = "🥊",
  initialChips = 1000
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
