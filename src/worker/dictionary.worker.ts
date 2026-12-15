import { isCorrectWord, normalizeNepaliWord, splitCaseSuffix, suggestWords } from "../lib/nepali";

interface InitMessage {
  id: number;
  type: "init";
  baseUrl: string;
}
interface ValidateMessage {
  id: number;
  type: "validate";
  words: string[];
}
interface SuggestMessage {
  id: number;
  type: "suggest";
  word: string;
  limit?: number;
}
interface SensesMessage {
  id: number;
  type: "senses";
  word: string;
}
interface PersonalWordsMessage {
  id: number;
  type: "setPersonalWords";
  words: string[];
}
type WorkerRequest =
  InitMessage | ValidateMessage | SuggestMessage | SensesMessage | PersonalWordsMessage;

type Shard = Record<string, string[]>;

interface WorkerScope {
  postMessage: (message: unknown) => void;
  onmessage: ((event: MessageEvent<WorkerRequest>) => void) | null;
}

const scope = self as unknown as WorkerScope;

let baseUrl = "";
let dictionaryWords: Set<string> | null = null;
let wordsByLength: Map<number, string[]> | null = null;
let loadingPromise: Promise<void> | null = null;
let personalWords = new Set<string>();
let validationCache = new Map<string, boolean>();
const suggestionCache = new Map<string, string[]>();
const shardCache = new Map<string, Promise<Shard>>();

function isGzip(buffer: ArrayBuffer): boolean {
  if (buffer.byteLength < 2) return false;
  const bytes = new Uint8Array(buffer, 0, 2);
  return bytes[0] === 0x1f && bytes[1] === 0x8b;
}

/**
 * Decode a downloaded dictionary asset. Static servers differ: some send the
 * `.gz` file as-is, while others add `Content-Encoding: gzip`, in which case
 * `fetch()` has already inflated the body. Checking the gzip magic bytes keeps
 * both cases working.
 */
async function decodeAsset(buffer: ArrayBuffer): Promise<string> {
  if (!isGzip(buffer)) return new TextDecoder().decode(buffer);
  if (typeof DecompressionStream === "undefined") {
    throw new Error("This browser does not support DecompressionStream.");
  }
  const stream = new Response(buffer).body?.pipeThrough(new DecompressionStream("gzip"));
  if (!stream) throw new Error("Could not decompress dictionary data.");
  return new Response(stream).text();
}

async function fetchGzipText(url: string): Promise<string> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to load ${url} (${response.status})`);
  }
  return decodeAsset(await response.arrayBuffer());
}

async function loadDictionary(): Promise<void> {
  if (dictionaryWords) return;
  if (!baseUrl) throw new Error("Dictionary worker has not been initialized.");
  if (!loadingPromise) {
    loadingPromise = (async () => {
      const text = await fetchGzipText(`${baseUrl}words.txt.gz`);
      const words = new Set<string>();
      const buckets = new Map<number, string[]>();
      for (const raw of text.split("\n")) {
        const word = raw.trim();
        if (!word) continue;
        words.add(word);
        const length = Array.from(word).length;
        const bucket = buckets.get(length);
        if (bucket) bucket.push(word);
        else buckets.set(length, [word]);
      }
      dictionaryWords = words;
      wordsByLength = buckets;
    })();
    loadingPromise.catch(() => {
      loadingPromise = null;
    });
  }
  await loadingPromise;
}

function isInvalidWord(word: string): boolean {
  if (!dictionaryWords) return false;
  if (personalWords.has(word)) return false;
  const cached = validationCache.get(word);
  if (cached !== undefined) return cached;
  const correct = isCorrectWord(word, dictionaryWords, personalWords);
  validationCache.set(word, correct);
  return !correct;
}

async function loadShard(firstCharacter: string): Promise<Shard | null> {
  const code = firstCharacter.codePointAt(0)?.toString(16).padStart(4, "0");
  if (!code) return null;
  const cached = shardCache.get(code);
  if (cached) return cached;
  const promise = (async (): Promise<Shard> => {
    const response = await fetch(`${baseUrl}meanings/${code}.json.gz`);
    if (!response.ok) {
      if (response.status === 404) return {};
      throw new Error(`Failed to load dictionary meanings (${response.status})`);
    }
    const text = await decodeAsset(await response.arrayBuffer());
    return JSON.parse(text) as Shard;
  })();
  shardCache.set(code, promise);
  promise.catch(() => shardCache.delete(code));
  return promise;
}

async function sensesForWord(
  word: string,
): Promise<{ senses: string[] | null; matchedWord?: string }> {
  const normalized = normalizeNepaliWord(word);
  if (!normalized) return { senses: null };
  const candidates = new Set<string>([normalized]);
  const split = splitCaseSuffix(normalized);
  if (split) candidates.add(split.stem);
  if (normalized.endsWith("े")) {
    candidates.add(`${normalized.slice(0, -1)}ु`);
    if (split) candidates.add(`${split.stem.slice(0, -1)}ु${split.suffix}`);
  }
  for (const candidate of candidates) {
    const shard = await loadShard(String.fromCodePoint(candidate.codePointAt(0) ?? 0));
    if (!shard) continue;
    const senses = shard[candidate];
    if (senses && senses.length > 0) {
      return { senses, matchedWord: candidate };
    }
  }
  return { senses: null };
}

async function handle(request: WorkerRequest): Promise<unknown> {
  switch (request.type) {
    case "init": {
      baseUrl = request.baseUrl.endsWith("/") ? request.baseUrl : `${request.baseUrl}/`;
      return { ready: true };
    }
    case "validate": {
      await loadDictionary();
      const unique = new Set<string>();
      for (const raw of request.words) {
        const normalized = normalizeNepaliWord(raw);
        if (normalized) unique.add(normalized);
      }
      const invalid: string[] = [];
      for (const word of unique) {
        if (isInvalidWord(word)) invalid.push(word);
      }
      return { invalid };
    }
    case "suggest": {
      await loadDictionary();
      const normalized = normalizeNepaliWord(request.word);
      if (!normalized || !dictionaryWords || !wordsByLength) return { suggestions: [] };
      const limit = request.limit ?? 8;
      const cacheKey = `${normalized}:${limit}`;
      const cached = suggestionCache.get(cacheKey);
      if (cached) return { suggestions: cached };
      const suggestions = suggestWords(normalized, dictionaryWords, wordsByLength, { limit });
      if (suggestionCache.size > 200) suggestionCache.clear();
      suggestionCache.set(cacheKey, suggestions);
      return { suggestions };
    }
    case "senses": {
      const result = await sensesForWord(request.word);
      return result;
    }
    case "setPersonalWords": {
      personalWords = new Set(
        request.words.map((word) => normalizeNepaliWord(word)).filter(Boolean),
      );
      validationCache = new Map();
      return { count: personalWords.size };
    }
    default: {
      throw new Error("Unknown dictionary request.");
    }
  }
}

scope.onmessage = (event) => {
  const request = event.data;
  handle(request)
    .then((result) => {
      scope.postMessage({ id: request.id, ok: true, result });
    })
    .catch((error: unknown) => {
      scope.postMessage({
        id: request.id,
        ok: false,
        error: error instanceof Error ? error.message : String(error),
      });
    });
};
