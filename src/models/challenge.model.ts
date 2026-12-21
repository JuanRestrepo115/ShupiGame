/**
 * Representa un reto físico 1v1 en Shupi Duel.
 * `chips` es la apuesta base que pone cada uno de los dos competidores al iniciar.
 * Las apuestas del pool de los espectadores se manejan por aparte.
 */
export interface Challenge {
  id: string;
  icon: string;
  name: string;
  description: string;
  chips: number;
}

/**
 * Crea un reto nuevo con sus datos principales.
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
