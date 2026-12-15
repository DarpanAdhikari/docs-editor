import { useCallback, useState } from "react";

export interface Preferences {
  /** Start the editor with Nepali spell check enabled. */
  spellcheckEnabled: boolean;
  /** Debounce before writing a change to IndexedDB, in milliseconds. */
  autoSaveDelay: number;
  /** Editor zoom percentage, 50–200. */
  zoom: number;
}

const STORAGE_KEY = "mero.preferences";

const DEFAULT_PREFERENCES: Preferences = {
  spellcheckEnabled: true,
  autoSaveDelay: 800,
  zoom: 100,
};

function clampZoom(value: number): number {
  return Math.min(200, Math.max(50, Math.round(value / 10) * 10));
}

function readPreferences(): Preferences {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PREFERENCES };
    const parsed = JSON.parse(raw) as Partial<Preferences>;
    return {
      spellcheckEnabled:
        typeof parsed.spellcheckEnabled === "boolean"
          ? parsed.spellcheckEnabled
          : DEFAULT_PREFERENCES.spellcheckEnabled,
      autoSaveDelay:
        typeof parsed.autoSaveDelay === "number" &&
        [500, 800, 1500, 3000].includes(parsed.autoSaveDelay)
          ? parsed.autoSaveDelay
          : DEFAULT_PREFERENCES.autoSaveDelay,
      zoom: typeof parsed.zoom === "number" ? clampZoom(parsed.zoom) : DEFAULT_PREFERENCES.zoom,
    };
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

export function usePreferences(): {
  preferences: Preferences;
  updatePreferences: (patch: Partial<Preferences>) => void;
} {
  const [preferences, setPreferences] = useState(readPreferences);

  const updatePreferences = useCallback((patch: Partial<Preferences>) => {
    setPreferences((previous) => {
      const next: Preferences = {
        ...previous,
        ...patch,
        zoom: patch.zoom === undefined ? previous.zoom : clampZoom(patch.zoom),
      };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Preferences stay in memory when storage is unavailable.
      }
      return next;
    });
  }, []);

  return { preferences, updatePreferences };
}

export { clampZoom };
