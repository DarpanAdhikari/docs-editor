import type { Editor } from "@tiptap/core";
import { BookOpen, Check, Loader2, Plus, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { replaceTextRange, type SpellWordTarget, spellWordFromEvent } from "@/editor/commands";
import { dictionaryClient } from "@/lib/dictionary-client";
import { Button } from "./ui/button";

interface ActiveTarget extends SpellWordTarget {
  x: number;
  y: number;
}

export interface SpellSuggestionPopoverProps {
  editor: Editor;
  onAddPersonalWord: (word: string) => void;
  onLookup: (word: string) => void;
}

/**
 * A lightweight suggestion card that appears when a highlighted Nepali word is
 * clicked. It deliberately avoids a portal so it stays inside the app tree and
 * inherits the current theme tokens.
 */
export function SpellSuggestionPopover({
  editor,
  onAddPersonalWord,
  onLookup,
}: SpellSuggestionPopoverProps) {
  const [target, setTarget] = useState<ActiveTarget | null>(null);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const dom = editor.view.dom;
    const handleClick = (event: MouseEvent) => {
      const word = spellWordFromEvent(editor, event.target);
      if (!word) return;
      event.preventDefault();
      event.stopPropagation();
      editor.commands.setTextSelection({ from: word.from, to: word.to });
      setTarget({ ...word, x: event.clientX, y: event.clientY });
    };
    dom.addEventListener("click", handleClick);
    return () => dom.removeEventListener("click", handleClick);
  }, [editor]);

  useEffect(() => {
    if (!target) return;
    let cancelled = false;
    setLoading(true);
    setSuggestions([]);
    setError(null);
    void dictionaryClient
      .suggest(target.word, 8)
      .then((next) => {
        if (!cancelled) setSuggestions(next);
      })
      .catch((cause) => {
        console.error(cause);
        if (!cancelled) setError("Suggestions could not be loaded.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [target]);

  useEffect(() => {
    if (!target) return;
    const closeOnOutsidePress = (event: PointerEvent) => {
      if (cardRef.current?.contains(event.target as Node)) return;
      setTarget(null);
    };
    const close = () => setTarget(null);
    const closeOnKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setTarget(null);
    };
    document.addEventListener("pointerdown", closeOnOutsidePress);
    document.addEventListener("keydown", closeOnKey);
    window.addEventListener("resize", close);
    editor.on("update", close);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsidePress);
      document.removeEventListener("keydown", closeOnKey);
      window.removeEventListener("resize", close);
      editor.off("update", close);
    };
  }, [target, editor]);

  if (!target) return null;

  const cardWidth = 300;
  const estimatedHeight = 280;
  const left = Math.max(8, Math.min(target.x - 24, window.innerWidth - cardWidth - 8));
  const top =
    target.y + estimatedHeight > window.innerHeight
      ? Math.max(8, target.y - estimatedHeight - 8)
      : target.y + 14;

  const apply = (word: string) => {
    replaceTextRange(editor, target.from, target.to, word);
    toast.success(`Replaced with “${word}”`);
    setTarget(null);
  };

  return (
    <div
      ref={cardRef}
      role="dialog"
      aria-label={`Spelling suggestions for ${target.word}`}
      className="fixed z-[80] w-[300px] rounded-xl border border-border bg-popover p-3 text-popover-foreground shadow-2xl"
      style={{ left, top }}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            Nepali spelling
          </p>
          <p className="truncate text-base font-semibold text-foreground">{target.word}</p>
        </div>
        <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-medium text-amber-700 dark:text-amber-300">
          Not in dictionary
        </span>
      </div>

      <div className="mt-2.5 min-h-[64px]">
        {loading ? (
          <div className="flex items-center gap-2 py-3 text-xs text-muted-foreground">
            <Loader2 className="h-3.5 w-3.5 animate-spin" /> Finding suggestions…
          </div>
        ) : error ? (
          <p className="py-2 text-xs text-destructive">{error}</p>
        ) : suggestions.length > 0 ? (
          <>
            <p className="mb-1 flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
              <Sparkles className="h-3 w-3" /> Did you mean
            </p>
            <div className="flex flex-wrap gap-1.5">
              {suggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => apply(suggestion)}
                  className="rounded-md border border-border bg-background px-2 py-1 text-xs font-medium text-foreground transition-colors hover:border-primary/50 hover:bg-primary/10 hover:text-primary"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </>
        ) : (
          <p className="py-2 text-xs text-muted-foreground">
            No close suggestions. Add the word below if it is spelled correctly.
          </p>
        )}
      </div>

      <div className="mt-2 flex flex-col gap-1 border-t border-border pt-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="justify-start px-2 text-xs"
          onClick={() => {
            onAddPersonalWord(target.word);
            setTarget(null);
          }}
        >
          <Plus className="h-3.5 w-3.5" /> Add “{target.word}” to personal words
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="justify-start px-2 text-xs"
          onClick={() => {
            onLookup(target.word);
            setTarget(null);
          }}
        >
          <BookOpen className="h-3.5 w-3.5" /> Look up meaning
        </Button>
        {suggestions.length > 0 ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="justify-start px-2 text-xs"
            onClick={() => {
              setTarget(null);
              toast.info("Kept the original spelling");
            }}
          >
            <Check className="h-3.5 w-3.5" /> Keep as written
          </Button>
        ) : null}
      </div>
    </div>
  );
}
