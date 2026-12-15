import { Extension } from "@tiptap/core";
import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { dictionaryClient } from "@/lib/dictionary-client";
import { normalizeNepaliWord, tokenizeNepaliWords } from "@/lib/nepali";

export type SpellcheckStatus = "idle" | "loading" | "ready" | "error";

export interface SpellcheckOptions {
  /** Whether spell check starts enabled. */
  initialEnabled: boolean;
  /** User-defined words that should never be marked. */
  personalWords: string[];
  onStatusChange?: (status: SpellcheckStatus) => void;
  onInvalidChange?: (invalidWords: string[]) => void;
}

interface SpellcheckState {
  enabled: boolean;
  invalidWords: string[];
  personalWords: string[];
  nonce: number;
  decorations: DecorationSet;
}

interface SpellcheckMeta {
  enabled?: boolean;
  personalWords?: string[];
  invalidWords?: string[];
  nonce?: number;
}

export const spellcheckPluginKey = new PluginKey<SpellcheckState>("meroNepaliSpellcheck");

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    spellcheck: {
      /** Turn Nepali spell checking on or off. */
      setSpellcheckEnabled: (enabled: boolean) => ReturnType;
      /** Replace the personal dictionary (words the user marked as correct). */
      setSpellcheckPersonalWords: (words: string[]) => ReturnType;
      /** Re-run the spell check for the current document. */
      refreshSpellcheck: () => ReturnType;
    };
  }
}

function collectNepaliWords(doc: ProseMirrorNode): Set<string> {
  const words = new Set<string>();
  doc.descendants((node) => {
    if (!node.isText || !node.text) return;
    for (const token of tokenizeNepaliWords(node.text)) {
      const normalized = normalizeNepaliWord(token.word);
      if (normalized) words.add(normalized);
    }
  });
  return words;
}

function buildDecorations(
  doc: ProseMirrorNode,
  invalidWords: ReadonlySet<string>,
  personalWords: ReadonlySet<string>,
): DecorationSet {
  if (invalidWords.size === 0) return DecorationSet.empty;
  const decorations: Decoration[] = [];
  doc.descendants((node, pos) => {
    if (!node.isText || !node.text) return;
    for (const token of tokenizeNepaliWords(node.text)) {
      const normalized = normalizeNepaliWord(token.word);
      if (!normalized || personalWords.has(normalized) || !invalidWords.has(normalized)) continue;
      decorations.push(
        Decoration.inline(pos + token.index, pos + token.index + token.word.length, {
          class: "spell-error",
        }),
      );
    }
  });
  return DecorationSet.create(doc, decorations);
}

function sameStringArray(a: readonly string[], b: readonly string[]): boolean {
  if (a.length !== b.length) return false;
  for (let index = 0; index < a.length; index += 1) {
    if (a[index] !== b[index]) return false;
  }
  return true;
}

export const NepaliSpellcheck = Extension.create<SpellcheckOptions>({
  name: "spellcheck",

  addOptions() {
    return {
      initialEnabled: true,
      personalWords: [],
      onStatusChange: undefined,
      onInvalidChange: undefined,
    };
  },

  addCommands() {
    return {
      setSpellcheckEnabled:
        (enabled: boolean) =>
        ({ tr }) => {
          tr.setMeta(spellcheckPluginKey, { enabled } satisfies SpellcheckMeta);
          return true;
        },
      setSpellcheckPersonalWords:
        (words: string[]) =>
        ({ tr }) => {
          tr.setMeta(spellcheckPluginKey, {
            personalWords: words.map((word) => normalizeNepaliWord(word)).filter(Boolean),
          } satisfies SpellcheckMeta);
          return true;
        },
      refreshSpellcheck:
        () =>
        ({ tr }) => {
          tr.setMeta(spellcheckPluginKey, { nonce: Date.now() } satisfies SpellcheckMeta);
          return true;
        },
    };
  },

  addProseMirrorPlugins() {
    const options = this.options;

    return [
      new Plugin<SpellcheckState>({
        key: spellcheckPluginKey,
        state: {
          init: () => ({
            enabled: options.initialEnabled,
            invalidWords: [],
            personalWords: options.personalWords
              .map((word) => normalizeNepaliWord(word))
              .filter(Boolean),
            nonce: 0,
            decorations: DecorationSet.empty,
          }),
          apply: (tr, previous, _oldState, newState) => {
            const meta = tr.getMeta(spellcheckPluginKey) as SpellcheckMeta | undefined;
            const enabled = meta?.enabled ?? previous.enabled;
            const invalidWords = meta?.invalidWords ?? previous.invalidWords;
            const personalWords = meta?.personalWords ?? previous.personalWords;
            const nonce = meta?.nonce ?? previous.nonce;
            const stateChanged =
              enabled !== previous.enabled ||
              invalidWords !== previous.invalidWords ||
              personalWords !== previous.personalWords ||
              nonce !== previous.nonce ||
              tr.docChanged;

            let decorations = previous.decorations;
            if (!enabled) {
              decorations = DecorationSet.empty;
            } else if (stateChanged) {
              decorations = buildDecorations(
                newState.doc,
                new Set(invalidWords),
                new Set(personalWords),
              );
            } else {
              decorations = previous.decorations.map(tr.mapping, tr.doc);
            }

            return { enabled, invalidWords, personalWords, nonce, decorations };
          },
        },
        props: {
          decorations: (state) => spellcheckPluginKey.getState(state)?.decorations,
        },
        view(editorView) {
          let timer: ReturnType<typeof setTimeout> | undefined;
          let disposed = false;
          let requestToken = 0;
          let lastStatus: SpellcheckStatus | null = null;

          const emitStatus = (status: SpellcheckStatus) => {
            if (lastStatus === status) return;
            lastStatus = status;
            options.onStatusChange?.(status);
          };

          const clearTimer = () => {
            if (timer !== undefined) {
              clearTimeout(timer);
              timer = undefined;
            }
          };

          const runScan = async (token: number) => {
            if (disposed) return;
            const state = spellcheckPluginKey.getState(editorView.state);
            if (!state?.enabled) {
              emitStatus("idle");
              return;
            }
            const words = collectNepaliWords(editorView.state.doc);
            if (words.size === 0) {
              if (state.invalidWords.length > 0) {
                editorView.dispatch(
                  editorView.state.tr.setMeta(spellcheckPluginKey, { invalidWords: [] }),
                );
                options.onInvalidChange?.([]);
              }
              emitStatus("idle");
              return;
            }
            emitStatus("loading");
            try {
              // Keep the worker in sync with the personal dictionary before validating.
              await dictionaryClient.setPersonalWords(state.personalWords);
              const invalidWords = await dictionaryClient.validateWords([...words]);
              if (disposed || token !== requestToken) return;
              const current = spellcheckPluginKey.getState(editorView.state);
              if (!current?.enabled) return;
              editorView.dispatch(
                editorView.state.tr.setMeta(spellcheckPluginKey, { invalidWords }),
              );
              options.onInvalidChange?.(invalidWords);
              emitStatus("ready");
            } catch (error) {
              if (disposed || token !== requestToken) return;
              console.error("Nepali spell check failed:", error);
              emitStatus("error");
            }
          };

          const schedule = (delay: number) => {
            clearTimer();
            const token = ++requestToken;
            timer = setTimeout(() => {
              timer = undefined;
              void runScan(token);
            }, delay);
          };

          const initialState = spellcheckPluginKey.getState(editorView.state);
          if (options.initialEnabled && initialState?.enabled) {
            schedule(0);
          }

          return {
            update(view, previousState) {
              const previous = spellcheckPluginKey.getState(previousState);
              const next = spellcheckPluginKey.getState(view.state);
              if (!next) return;
              if (!next.enabled) {
                if (previous?.enabled) {
                  clearTimer();
                  requestToken += 1;
                  options.onInvalidChange?.([]);
                }
                emitStatus("idle");
                return;
              }
              if (!previous?.enabled) {
                schedule(0);
                return;
              }
              if (view.state.doc !== previousState.doc) {
                schedule(650);
                return;
              }
              if (
                next.nonce !== previous.nonce ||
                !sameStringArray(next.personalWords, previous.personalWords)
              ) {
                schedule(0);
              }
            },
            destroy() {
              disposed = true;
              requestToken += 1;
              clearTimer();
            },
          };
        },
      }),
    ];
  },
});
