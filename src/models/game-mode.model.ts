/**
 * Available match intensity modes in Shupi Duel.
 */
export type GameMode = "normal" | "alcoholismo" | "dipsomano";

/**
 * Display metadata for a selectable game mode.
 */
export interface GameModeOption {
  id: GameMode;
  label: string;
  icon: string;
  description: string;
}

/**
 * Ordered list of game modes shown when creating a match.
 */
export const GAME_MODE_OPTIONS: GameModeOption[] = [
  {
    id: "normal",
    label: "Normal",
    icon: "🎯",
    description: "Retos físicos clásicos y apuestas entre amigos.",
  },
  {
    id: "alcoholismo",
    label: "Alcoholismo",
    icon: "🍺",
    description: "Duelos con tragos, brindis y castigos incluidos.",
  },
  {
    id: "dipsomano",
    label: "Dipsómano",
    icon: "🔥",
    description: "Intensidad extrema solo para los más valientes.",
  },
];
