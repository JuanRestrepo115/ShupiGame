import { type Player, createPlayer } from "../models";

const STORAGE_KEY = "shupi_duel_player";

/**
 * Service responsible for persisting and loading the local competitor profile.
 */
export class PlayerService {
  /**
   * Returns the saved player from localStorage, or null if none exists yet.
   */
  getSavedPlayer(): Player | null {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return null;
    }

    try {
      const parsed = JSON.parse(raw) as Player;
      if (!parsed || typeof parsed.id !== "string" || typeof parsed.name !== "string") {
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  }

  /**
   * Creates and saves a new competitor profile locally.
   */
  savePlayer(name: string, icon?: string): Player {
    const id = crypto.randomUUID();
    const chosenIcon = icon && icon.trim().length > 0 ? icon.trim() : "🥊";
    const player = createPlayer(id, name.trim(), chosenIcon);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(player));
    return player;
  }

  /**
   * Clears the saved competitor profile from localStorage.
   */
  clearPlayer(): void {
    localStorage.removeItem(STORAGE_KEY);
  }
}
