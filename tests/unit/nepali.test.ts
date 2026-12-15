import { describe, expect, it } from "vitest";
import {
  isCorrectWord,
  letterVariants,
  maxSuggestionDistance,
  normalizeNepaliWord,
  splitCaseSuffix,
  suggestWords,
  tokenizeNepaliWords,
} from "@/lib/nepali";

describe("tokenizeNepaliWords", () => {
  it("extracts words and their indices", () => {
    expect(tokenizeNepaliWords("नमस्ते नेपाल")).toEqual([
      { word: "नमस्ते", index: 0 },
      { word: "नेपाल", index: 7 },
    ]);
  });

  it("does not include a sentence-ending danda in the word", () => {
    expect(tokenizeNepaliWords("नेपाल। हो।").map((token) => token.word)).toEqual(["नेपाल", "हो"]);
  });

  it("does not treat Devanagari digits as words", () => {
    expect(tokenizeNepaliWords("२०८२ साल").map((token) => token.word)).toEqual(["साल"]);
  });

  it("ignores Latin text", () => {
    expect(tokenizeNepaliWords("Mero Document")).toEqual([]);
  });
});

describe("Nepali word helpers", () => {
  it("normalizes zero-width joiners", () => {
    expect(normalizeNepaliWord("नेपा\u200Dल")).toBe("नेपाल");
  });

  it("splits common case suffixes", () => {
    expect(splitCaseSuffix("नेपालमा")).toEqual({ stem: "नेपाल", suffix: "मा" });
    expect(splitCaseSuffix("घर")).toBeNull();
  });

  it("generates a stem variant for suffixed words", () => {
    expect(letterVariants("नेपालमा")).toContain("नेपाल");
  });

  it("accepts inflected forms when the stem is in the dictionary", () => {
    const dictionary = new Set(["नेपाल"]);
    expect(isCorrectWord("नेपाल", dictionary)).toBe(true);
    expect(isCorrectWord("नेपालमा", dictionary)).toBe(true);
    expect(isCorrectWord("काठमाडौं", dictionary)).toBe(false);
  });

  it("scales the suggestion radius with word length", () => {
    expect(maxSuggestionDistance(2)).toBe(1);
    expect(maxSuggestionDistance(5)).toBe(2);
    expect(maxSuggestionDistance(9)).toBe(3);
  });

  it("suggests nearby dictionary words", () => {
    const dictionary = new Set(["नेपाल", "नेपाली", "काठमाडौं"]);
    const wordsByLength = new Map<number, string[]>([
      [5, ["नेपाल"]],
      [6, ["नेपाली"]],
      [8, ["काठमाडौं"]],
    ]);
    expect(suggestWords("नेपल", dictionary, wordsByLength)).toContain("नेपाल");
  });
});
