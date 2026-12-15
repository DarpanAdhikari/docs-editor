#!/usr/bin/env node
/**
 * Builds the compact, lazily-loaded Nepali dictionary used by the app.
 *
 * Source: legacy/assets/js/data.json (the original ~26 MB JSON dictionary)
 * Output: public/dictionary/
 *   words.txt.gz          – one word per line, used for spell checking
 *   meanings/<hex>.json.gz – meanings sharded by the first code point of a word
 *   meta.json             – counts + shard index
 *
 * The output is committed to the repository so production builds do not need
 * the original source file. Run `npm run build:dictionary` after updating the
 * source dictionary.
 */
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const sourcePath = join(root, "legacy/assets/js/data.json");
const outDir = join(root, "public/dictionary");

if (!existsSync(sourcePath)) {
  console.error(
    `Dictionary source not found at ${sourcePath}.\n` +
      "Place the original data.json there (or restore legacy/assets/js/data.json) and re-run.",
  );
  process.exit(1);
}

/** Normalize a dictionary key the same way the app does. */
function normalizeKey(key) {
  return key
    .normalize("NFC")
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .trim();
}

/** All usable forms of a dictionary key: whole phrase + slash alternatives + zero-width-stripped. */
function variantsOf(key) {
  const variants = new Set();
  const add = (value) => {
    const v = normalizeKey(value);
    if (v) variants.add(v);
  };
  add(key);
  for (const part of key.split("/")) add(part);
  for (const part of key.split("/")) {
    add(part.replace(/[\u200B-\u200D\uFEFF]/g, ""));
  }
  return [...variants];
}

const source = JSON.parse(readFileSync(sourcePath, "utf8"));
const entries = Object.entries(source);
if (entries.length < 1000) {
  throw new Error(`Unexpected dictionary size: ${entries.length}`);
}

/** @type {Map<string, string[]>} normalized word -> senses */
const meanings = new Map();
/** @type {Set<string>} */
const words = new Set();

for (const [rawKey, value] of entries) {
  const senses = Array.isArray(value?.senses)
    ? value.senses.filter((s) => typeof s === "string")
    : [];
  if (senses.length === 0) continue;

  for (const variant of variantsOf(rawKey)) {
    // Meanings: whole phrases are allowed, variants share the same senses.
    const existing = meanings.get(variant);
    if (!existing) {
      meanings.set(variant, senses);
    } else if (existing !== senses) {
      // Merge senses for normalized collisions (dedupe by string).
      const merged = new Set([...existing, ...senses]);
      meanings.set(variant, [...merged]);
    }

    // Spell-check list only needs single tokens (no whitespace).
    if (!/\s/.test(variant)) words.add(variant);
  }
}

const sortedWords = [...words].sort((a, b) => a.localeCompare(b, "ne"));
const wordsText = `${sortedWords.join("\n")}\n`;
const wordsGz = gzipSync(Buffer.from(wordsText, "utf8"), { level: 9 });

/** @type {Map<string, Record<string, string[]>>} */
const shardMap = new Map();
for (const [word, senses] of [...meanings.entries()].sort(([a], [b]) => a.localeCompare(b, "ne"))) {
  const first = String.fromCodePoint(word.codePointAt(0));
  if (!shardMap.has(first)) shardMap.set(first, {});
  shardMap.get(first)[word] = senses;
}

rmSync(outDir, { recursive: true, force: true });
mkdirSync(join(outDir, "meanings"), { recursive: true });

writeFileSync(join(outDir, "words.txt.gz"), wordsGz);

const shards = [];
let totalMeaningsGz = 0;
for (const [first, map] of [...shardMap.entries()].sort(([a], [b]) => a.localeCompare(b, "ne"))) {
  const code = first.codePointAt(0).toString(16).padStart(4, "0");
  const json = JSON.stringify(map);
  const gz = gzipSync(Buffer.from(json, "utf8"), { level: 9 });
  writeFileSync(join(outDir, "meanings", `${code}.json.gz`), gz);
  totalMeaningsGz += gz.length;
  shards.push({ code, count: Object.keys(map).length, bytes: gz.length });
}

writeFileSync(
  join(outDir, "meta.json"),
  `${JSON.stringify(
    {
      version: 1,
      sourceEntries: entries.length,
      spellWords: sortedWords.length,
      meaningEntries: meanings.size,
      shardCount: shards.length,
      wordsGzBytes: wordsGz.length,
      meaningsGzBytes: totalMeaningsGz,
      shards,
    },
    null,
    2,
  )}\n`,
);

const mb = (n) => `${(n / 1024 / 1024).toFixed(2)} MB`;
console.log(`Dictionary built in ${outDir}`);
console.log(`  source entries : ${entries.length}`);
console.log(`  spell words    : ${sortedWords.length} (${mb(wordsGz.length)} gzipped)`);
console.log(
  `  meaning entries: ${meanings.size} across ${shards.length} shards (${mb(totalMeaningsGz)} gzipped)`,
);
