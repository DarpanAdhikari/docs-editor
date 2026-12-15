/**
 * Typed client for the dictionary web worker.
 *
 * The worker is created lazily so the 400 KB word list and the meanings shards
 * are only downloaded when the user enables spell check, looks up a meaning or
 * opens the dictionary.
 */

export interface SensesResult {
  senses: string[] | null;
  matchedWord?: string;
}

interface WorkerResponse {
  id: number;
  ok: boolean;
  result?: unknown;
  error?: string;
}

type PendingRequest = {
  resolve: (value: unknown) => void;
  reject: (reason: Error) => void;
};

class DictionaryClient {
  private worker: Worker | null = null;
  private nextId = 1;
  private initialized = false;
  private pending = new Map<number, PendingRequest>();

  private getWorker(): Worker {
    if (this.worker) return this.worker;
    const worker = new Worker(new URL("../worker/dictionary.worker.ts", import.meta.url), {
      type: "module",
      name: "mero-dictionary",
    });
    worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
      const response = event.data;
      const pending = this.pending.get(response.id);
      if (!pending) return;
      this.pending.delete(response.id);
      if (response.ok) pending.resolve(response.result);
      else pending.reject(new Error(response.error ?? "Dictionary request failed."));
    };
    worker.onerror = (event) => {
      const error = new Error(event.message || "Dictionary worker crashed.");
      for (const pending of this.pending.values()) pending.reject(error);
      this.pending.clear();
      worker.terminate();
      this.worker = null;
      this.initialized = false;
    };
    this.worker = worker;
    return worker;
  }

  private request<T>(type: string, payload: Record<string, unknown> = {}): Promise<T> {
    const worker = this.getWorker();
    const id = this.nextId++;
    return new Promise<T>((resolve, reject) => {
      this.pending.set(id, { resolve: resolve as (value: unknown) => void, reject });
      worker.postMessage({ id, type, ...payload });
    });
  }

  private async ensureInitialized(): Promise<void> {
    if (this.initialized) return;
    const baseUrl = new URL("dictionary/", document.baseURI).href;
    await this.request("init", { baseUrl });
    this.initialized = true;
  }

  /** Trigger dictionary loading (e.g. when spell check is switched on). */
  async ready(): Promise<void> {
    await this.ensureInitialized();
    await this.request("validate", { words: [] });
  }

  async validateWords(words: string[]): Promise<string[]> {
    await this.ensureInitialized();
    const result = await this.request<{ invalid: string[] }>("validate", { words });
    return result.invalid;
  }

  async suggest(word: string, limit = 8): Promise<string[]> {
    await this.ensureInitialized();
    const result = await this.request<{ suggestions: string[] }>("suggest", { word, limit });
    return result.suggestions;
  }

  async getSenses(word: string): Promise<SensesResult> {
    await this.ensureInitialized();
    return this.request<SensesResult>("senses", { word });
  }

  async setPersonalWords(words: string[]): Promise<void> {
    await this.ensureInitialized();
    await this.request("setPersonalWords", { words });
  }
}

export const dictionaryClient = new DictionaryClient();
