import type { GameMode } from "./game-mode.model";
import type { Player } from "./player.model";

/**
 * Represents an active local Wi-Fi match room.
 */
export interface Room {
  code: string;
  hostId: string;
  hostAddress: string;
  mode: GameMode;
  players: Player[];
}
