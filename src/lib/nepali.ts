/**
 * Pure Nepali text helpers shared by the dictionary worker, the spell-check
 * ProseMirror plugin and the dictionary dialog. Keeping these pure makes them
 * easy to test without browser APIs.
 */

/** Longest suffixes first so "हरूमा" wins over "मा". */
export const NEPALI_SUFFIXES = [
  "हरूलाई",
  "हरूद्वारा",
  "हरूसँग",
  "हरूबाट",
  "हरूले",
  "हरूको",
  "हरूका",
  "हरूमा",
  "हरुलाई",
  "हरुद्वारा",
  "हरुसँग",
  "हरुबाट",
  "हरुले",
  "हरुको",
  "हरुका",
  "हरुमा",
  "सँगको",
  "सँगका",
  "सँगकि",
  "सँगकी",
  "लाई",
  "बाट",
  "द्वारा",
  "होस्",
  "हरू",
  "हरु",
  "सँग",
  "ले",
  "मा",
  "का",
  "को",
  "कि",
  "की",
].sort((a, b) => b.length - a.length);

/** Common look-alike / sound-alike pairs in Nepali typing. */
const CONFUSION_PAIRS: Array<[string, string]> = [
  ["ि", "ी"],
  ["ु", "ू"],
  ["ै", "ौ"],
  ["ु", "े"],
  ["े", "ो"],
  ["ा", "ो"],
  ["ँ", "ं"],
  ["ृ", "ॄ"],
  ["ङ्", "ं"],
  ["ङ्", "ँ"],
  ["इ", "ई"],
  ["उ", "ऊ"],
  ["ब", "व"],
  ["ऐ", "ए"],
  ["ए", "य"],
  ["श", "स"],
  ["श", "ष"],
  ["ष", "स"],
  ["श्री", "श्रि"],
  ["ण", "न"],
  ["त", "ट"],
  ["थ", "ठ"],
  ["द", "ड"],
  ["ध", "ढ"],
];

/**
 * Devanagari word tokens (including ZWJ/ZWNJ inside words).
 *
 * U+0964–U+096F covers the danda, double danda and Devanagari digits, which
 * must not be part of a word: otherwise “नेपाल।” would be looked up with the
 * sentence-ending danda attached and reported as a misspelling.
 */
export function tokenizeNepaliWords(text: string): Array<{ word: string; index: number }> {
  const regex = /[\u0900-\u0963\u0972-\u097F\u200C\u200D]+/gu;
  const tokens: Array<{ word: string; index: number }> = [];
  for (const match of text.matchAll(regex)) {
    if (match.index === undefined) continue;
    tokens.push({ word: match[0], index: match.index });
  }
  return tokens;
}

/** NFC-normalized word with zero-width joiners removed. */
export function normalizeNepaliWord(word: string): string {
  return word
    .normalize("NFC")
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .trim();
}

/** If `word` ends with a common case suffix, return the stem and the suffix. */
export function splitCaseSuffix(word: string): { stem: string; suffix: string } | null {
  for (const suffix of NEPALI_SUFFIXES) {
    if (word.length > suffix.length + 1 && word.endsWith(suffix)) {
      return { stem: word.slice(0, -suffix.length), suffix };
    }
  }
  return null;
}

/** Words worth checking against the dictionary. */
export function letterVariants(word: string): string[] {
  const normalized = normalizeNepaliWord(word);
  const variants = new Set([normalized]);
  // Common typing convention: "े" at the end is often meant to be "ु".
  if (normalized.endsWith("े")) variants.add(`${normalized.slice(0, -1)}ु`);
  // Independently normalize the stem, so suffix + variant combinations work.
  const split = splitCaseSuffix(normalized);
  if (split) {
    variants.add(split.stem);
    if (split.stem.endsWith("े")) variants.add(`${split.stem.slice(0, -1)}ु`);
    variants.add(
      `${split.stem.endsWith("े") ? `${split.stem.slice(0, -1)}ु` : split.stem}${split.suffix}`,
    );
  }
  return [...variants];
}

export function isCorrectWord(
  word: string,
  dictionary: ReadonlySet<string>,
  personalDictionary?: ReadonlySet<string>,
): boolean {
  const normalized = normalizeNepaliWord(word);
  if (!normalized) return true;
  if (personalDictionary?.has(normalized)) return true;
  for (const variant of letterVariants(normalized)) {
    if (dictionary.has(variant)) return true;
  }
  return false;
}

export function confusionVariants(word: string): string[] {
  const results = new Set<string>();
  for (const [first, second] of CONFUSION_PAIRS) {
    if (word.includes(first)) {
      results.add(word.split(first).join(second));
    }
    if (word.includes(second)) {
      results.add(word.split(second).join(first));
    }
  }
  results.delete(word);
  return [...results];
}

/** Optimal-string-alignment distance with early exit beyond `maxDistance`. */
export function boundedDamerauLevenshtein(
  a: string,
  b: string,
  maxDistance: number,
): number | null {
  const source = Array.from(a);
  const target = Array.from(b);
  const m = source.length;
  const n = target.length;
  if (Math.abs(m - n) > maxDistance) return null;
  if (m === 0) return n <= maxDistance ? n : null;
  if (n === 0) return m <= maxDistance ? m : null;

  let prev2 = new Array<number>(n + 1).fill(0);
  let prev = new Array<number>(n + 1);
  let curr = new Array<number>(n + 1);
  for (let j = 0; j <= n; j += 1) prev[j] = j;

  for (let i = 1; i <= m; i += 1) {
    curr[0] = i;
    let rowMin = i;
    for (let j = 1; j <= n; j += 1) {
      const cost = source[i - 1] === target[j - 1] ? 0 : 1;
      let value = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && source[i - 1] === target[j - 2] && source[i - 2] === target[j - 1]) {
        value = Math.min(value, prev2[j - 2] + 1);
      }
      curr[j] = value;
      if (value < rowMin) rowMin = value;
    }
    if (rowMin > maxDistance) return null;
    [prev2, prev, curr] = [prev, curr, prev2];
  }
  const distance = prev[n];
  return distance <= maxDistance ? distance : null;
}

function commonPrefixLength(a: string, b: string): number {
  const source = Array.from(a);
  const target = Array.from(b);
  let index = 0;
  while (index < source.length && index < target.length && source[index] === target[index]) {
    index += 1;
  }
  return index;
}

export function maxSuggestionDistance(length: number): number {
  if (length <= 3) return 1;
  if (length <= 6) return 2;
  return 3;
}

interface SuggestionCandidate {
  word: string;
  distance: number;
}

/**
 * Suggest similar dictionary words. The word list is bucketed by code-point
 * length so a typo check only scans plausible lengths instead of all 113k
 * words.
 */
export function suggestWords(
  word: string,
  dictionary: ReadonlySet<string>,
  wordsByLength: ReadonlyMap<number, readonly string[]>,
  options: { limit?: number; maxDistance?: number } = {},
): string[] {
  const normalized = normalizeNepaliWord(word);
  if (!normalized) return [];
  const limit = options.limit ?? 8;
  const maxDistance = options.maxDistance ?? maxSuggestionDistance(Array.from(normalized).length);
  const candidates = new Map<string, SuggestionCandidate>();

  const add = (candidate: string, distance: number) => {
    if (candidate === normalized || !dictionary.has(candidate)) return;
    const existing = candidates.get(candidate);
    if (!existing || distance < existing.distance) {
      candidates.set(candidate, { word: candidate, distance });
    }
  };

  // Instant wins from confusable character pairs.
  for (const variant of confusionVariants(normalized)) {
    if (dictionary.has(variant)) add(variant, 0.25);
  }

  const scan = (target: string, transform?: (candidate: string) => string) => {
    const targetChars = Array.from(target).length;
    for (
      let length = Math.max(1, targetChars - maxDistance);
      length <= targetChars + maxDistance;
      length += 1
    ) {
      const bucket = wordsByLength.get(length);
      if (!bucket) continue;
      for (const candidate of bucket) {
        if (candidate === target) continue;
        const distance = boundedDamerauLevenshtein(target, candidate, maxDistance);
        if (distance === null) continue;
        add(transform ? transform(candidate) : candidate, distance);
      }
    }
  };

  scan(normalized);

  // If the word carries a case suffix, also suggest "valid stem + suffix".
  const split = splitCaseSuffix(normalized);
  if (split) {
    scan(split.stem, (candidate) => `${candidate}${split.suffix}`);
  }

  return [...candidates.values()]
    .sort((a, b) => {
      if (a.distance !== b.distance) return a.distance - b.distance;
      const prefixDiff =
        commonPrefixLength(normalized, b.word) - commonPrefixLength(normalized, a.word);
      if (prefixDiff !== 0) return prefixDiff;
      const lengthDiff =
        Math.abs(Array.from(a.word).length - Array.from(normalized).length) -
        Math.abs(Array.from(b.word).length - Array.from(normalized).length);
      if (lengthDiff !== 0) return lengthDiff;
      return a.word.localeCompare(b.word, "ne");
    })
    .slice(0, limit)
    .map((item) => item.word);
}
