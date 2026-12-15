import { BookOpen, Check, Loader2, Plus, Search, Sparkles, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { dictionaryClient } from "@/lib/dictionary-client";
import { normalizeNepaliWord } from "@/lib/nepali";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";
import { Modal } from "./ui/dialog";

interface LookupResult {
  word: string;
  senses: string[] | null;
  matchedWord?: string;
}

export interface DictionaryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialWord?: string;
  personalWords: string[];
  onAddPersonalWord: (word: string) => void;
  onRemovePersonalWord: (word: string) => void;
}

export function DictionaryDialog({
  open,
  onOpenChange,
  initialWord = "",
  personalWords,
  onAddPersonalWord,
  onRemovePersonalWord,
}: DictionaryDialogProps) {
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<LookupResult | null>(null);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => inputRef.current?.focus(), 80);
    return () => window.clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    setQuery(initialWord);
    setResult(null);
    setSuggestions([]);
    setError(null);
  }, [open, initialWord]);

  useEffect(() => {
    if (!open) return;
    const word = normalizeNepaliWord(query);
    if (!word) {
      setResult(null);
      setSuggestions([]);
      setLoading(false);
      setError(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);
    const timer = window.setTimeout(() => {
      void (async () => {
        try {
          const lookup = await dictionaryClient.getSenses(word);
          if (cancelled) return;
          setResult({ word, senses: lookup.senses, matchedWord: lookup.matchedWord });
          if (!lookup.senses) {
            const next = await dictionaryClient.suggest(word, 10);
            if (!cancelled) setSuggestions(next);
          } else {
            setSuggestions([]);
          }
          if (!cancelled) setLoading(false);
        } catch (cause) {
          if (cancelled) return;
          console.error(cause);
          setError("The dictionary could not be loaded. Check your connection and try again.");
          setLoading(false);
        }
      })();
    }, 280);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [open, query]);

  const normalizedQuery = normalizeNepaliWord(query);
  const isPersonal = useMemo(
    () => personalWords.some((word) => word === normalizedQuery),
    [personalWords, normalizedQuery],
  );

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={
        <span className="inline-flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-primary" />
          Nepali dictionary
        </span>
      }
      description="Look up Devanagari words, browse meanings and build your personal word list."
      size="lg"
    >
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          ref={inputRef}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Type a Nepali word, e.g. नेपाल"
          aria-label="Look up a Nepali word"
          className="h-11 w-full rounded-xl border border-input bg-background pl-10 pr-10 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25"
        />
        {loading ? (
          <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground" />
        ) : query ? (
          <button
            type="button"
            onClick={() => setQuery("")}
            aria-label="Clear word"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        ) : null}
      </div>

      <div className="mt-4 min-h-[180px]">
        {error ? (
          <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
            {error}
          </div>
        ) : !normalizedQuery ? (
          <div className="rounded-xl border border-dashed border-border bg-muted/30 p-6 text-center">
            <Sparkles className="mx-auto h-7 w-7 text-muted-foreground/60" />
            <p className="mt-2 text-sm font-medium text-foreground">Search the Nepali dictionary</p>
            <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">
              The dictionary is stored locally and loads on demand, so it also works offline once
              opened. Words you add below are never flagged by spell check.
            </p>
          </div>
        ) : result?.senses && result.senses.length > 0 ? (
          <div className="rounded-xl border border-border bg-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
              <div>
                <h3 className="text-lg font-semibold tracking-tight text-foreground">
                  {result.word}
                </h3>
                {result.matchedWord && result.matchedWord !== result.word ? (
                  <p className="text-xs text-muted-foreground">
                    Showing the base entry “{result.matchedWord}”
                  </p>
                ) : (
                  <p className="text-xs text-muted-foreground">Dictionary entry</p>
                )}
              </div>
              <Button
                type="button"
                variant={isPersonal ? "secondary" : "outline"}
                size="sm"
                disabled={isPersonal}
                onClick={() => onAddPersonalWord(result.matchedWord ?? result.word)}
              >
                {isPersonal ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                {isPersonal ? "In personal words" : "Add to personal words"}
              </Button>
            </div>
            <ol className="mt-3 space-y-2">
              {result.senses.map((sense, index) => (
                <li key={`${index}-${sense}`} className="flex gap-2.5 text-sm leading-relaxed">
                  <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-muted text-[10px] font-semibold tabular-nums text-muted-foreground">
                    {index + 1}
                  </span>
                  <span className="min-w-0 text-foreground">{sense}</span>
                </li>
              ))}
            </ol>
          </div>
        ) : result && result.senses === null ? (
          <div className="rounded-xl border border-border bg-card p-4">
            <p className="text-sm font-medium text-foreground">
              No entry found for “{result.word}”
            </p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Check the spelling, or add the word to your personal dictionary if it is a name or a
              regional word.
            </p>
            <Button
              type="button"
              variant={isPersonal ? "secondary" : "outline"}
              size="sm"
              className="mt-3"
              disabled={isPersonal}
              onClick={() => onAddPersonalWord(result.word)}
            >
              {isPersonal ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
              {isPersonal ? "In personal words" : "Add to personal words"}
            </Button>
            {suggestions.length > 0 ? (
              <div className="mt-4">
                <p className="text-xs font-medium text-muted-foreground">Did you mean:</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {suggestions.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => setQuery(suggestion)}
                      className="rounded-full border border-border bg-background px-2.5 py-1 text-xs text-foreground transition-colors hover:border-primary/40 hover:bg-accent"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="mt-6 border-t border-border pt-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-semibold text-foreground">Personal dictionary</h4>
            <p className="text-xs text-muted-foreground">
              {personalWords.length === 0
                ? "No personal words yet."
                : `${personalWords.length} ${personalWords.length === 1 ? "word" : "words"} ignored by spell check.`}
            </p>
          </div>
        </div>
        {personalWords.length > 0 ? (
          <div className="mt-2.5 flex max-h-28 flex-wrap gap-1.5 overflow-y-auto">
            {personalWords.map((word) => (
              <span
                key={word}
                className={cn(
                  "inline-flex items-center gap-1 rounded-full border border-border bg-muted/60 py-1 pl-2.5 pr-1 text-xs text-foreground",
                )}
              >
                {word}
                <button
                  type="button"
                  onClick={() => onRemovePersonalWord(word)}
                  aria-label={`Remove ${word} from personal dictionary`}
                  className="rounded-full p-0.5 text-muted-foreground transition-colors hover:bg-background hover:text-destructive"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        ) : null}
      </div>
    </Modal>
  );
}
