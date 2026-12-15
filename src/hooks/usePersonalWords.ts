import { useCallback, useState } from "react";
import { normalizeNepaliWord } from "@/lib/nepali";

const STORAGE_KEY = "mero.personalWords";
const MAX_WORDS = 1000;

function readPersonalWords(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    for (const value of parsed) {
      if (typeof value !== "string") continue;
      const word = normalizeNepaliWord(value);
      if (word) seen.add(word);
      if (seen.size >= MAX_WORDS) break;
    }
    return [...seen];
  } catch {
    return [];
  }
}

function persist(words: string[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(words));
  } catch {
    // Personal words still apply for this session.
  }
}

export function usePersonalWords(): {
  personalWords: string[];
  addPersonalWord: (word: string) => boolean;
  removePersonalWord: (word: string) => void;
} {
  const [personalWords, setPersonalWords] = useState(readPersonalWords);

  const addPersonalWord = useCallback((raw: string) => {
    const word = normalizeNepaliWord(raw);
    if (!word) return false;
    let added = false;
    setPersonalWords((previous) => {
      if (previous.includes(word)) return previous;
      const next = [...previous, word].slice(-MAX_WORDS);
      added = true;
      persist(next);
      return next;
    });
    return added;
  }, []);

  const removePersonalWord = useCallback((raw: string) => {
    const word = normalizeNepaliWord(raw);
    setPersonalWords((previous) => {
      if (!previous.includes(word)) return previous;
      const next = previous.filter((item) => item !== word);
      persist(next);
      return next;
    });
  }, []);

  return { personalWords, addPersonalWord, removePersonalWord };
}
