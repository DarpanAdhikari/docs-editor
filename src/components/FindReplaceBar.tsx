import type { Editor } from "@tiptap/core";
import {
  CaseSensitive,
  ChevronDown,
  ChevronUp,
  Replace,
  ReplaceAll,
  Search,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  applySearch,
  clearSearch,
  collectSearchMatches,
  findNextMatch,
  findPreviousMatch,
  replaceAllMatches,
  replaceNextMatch,
} from "@/editor/search";
import { cn } from "@/lib/utils";
import { Tooltip } from "./ui/tooltip";

function IconButton({
  label,
  onClick,
  disabled,
  active,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  active?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Tooltip content={label}>
      <button
        type="button"
        aria-label={label}
        aria-pressed={active}
        onClick={onClick}
        disabled={disabled}
        className={cn(
          "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 disabled:pointer-events-none disabled:opacity-40",
          active && "bg-primary/10 text-primary",
        )}
      >
        {children}
      </button>
    </Tooltip>
  );
}

export function FindReplaceBar({
  editor,
  open,
  onClose,
}: {
  editor: Editor;
  open: boolean;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const [replacement, setReplacement] = useState("");
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [wholeWord, setWholeWord] = useState(false);
  const [showReplace, setShowReplace] = useState(true);
  const [matches, setMatches] = useState<Array<{ from: number; to: number }>>([]);
  const [docVersion, setDocVersion] = useState(0);
  const [selectionVersion, setSelectionVersion] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const selectionVersionValue = selectionVersion;

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    }, 60);
    return () => window.clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onDocUpdate = () => setDocVersion((value) => value + 1);
    const onSelectionUpdate = () => setSelectionVersion((value) => value + 1);
    editor.on("update", onDocUpdate);
    editor.on("selectionUpdate", onSelectionUpdate);
    return () => {
      editor.off("update", onDocUpdate);
      editor.off("selectionUpdate", onSelectionUpdate);
    };
  }, [open, editor]);

  useEffect(() => {
    if (!open) return;
    // Re-run whenever the document changes, even if the query is unchanged.
    void docVersion;
    const searchQuery = applySearch(editor, {
      query,
      replacement,
      caseSensitive,
      wholeWord,
    });
    setMatches(collectSearchMatches(editor.state, searchQuery));
  }, [open, editor, query, replacement, caseSensitive, wholeWord, docVersion]);

  useEffect(() => {
    if (open) return;
    if (!editor.isDestroyed) clearSearch(editor);
    setMatches([]);
  }, [open, editor]);

  useEffect(
    () => () => {
      if (!editor.isDestroyed) clearSearch(editor);
    },
    [editor],
  );

  const activeIndex = useMemo(() => {
    void selectionVersionValue;
    if (!open || matches.length === 0) return -1;
    const { from, to } = editor.state.selection;
    const exact = matches.findIndex((match) => match.from === from && match.to === to);
    if (exact !== -1) return exact;
    return matches.findIndex((match) => from >= match.from && from <= match.to);
  }, [matches, editor, selectionVersionValue, open]);

  const syncQuery = () => {
    const searchQuery = applySearch(editor, { query, replacement, caseSensitive, wholeWord });
    setMatches(collectSearchMatches(editor.state, searchQuery));
  };

  const handleNext = () => {
    syncQuery();
    if (!query) return;
    findNextMatch(editor);
  };

  const handlePrevious = () => {
    syncQuery();
    if (!query) return;
    findPreviousMatch(editor);
  };

  const handleReplace = () => {
    if (!query) return;
    syncQuery();
    replaceNextMatch(editor);
  };

  const handleReplaceAll = () => {
    if (!query) return;
    syncQuery();
    const count = collectSearchMatches(
      editor.state,
      applySearch(editor, { query, replacement, caseSensitive, wholeWord }),
    ).length;
    if (count === 0) return;
    replaceAllMatches(editor);
    toast.success(`Replaced ${count} ${count === 1 ? "match" : "matches"}`);
  };

  if (!open) return null;

  const label = !query
    ? ""
    : matches.length === 0
      ? "No matches"
      : activeIndex >= 0
        ? `${activeIndex + 1} of ${matches.length}`
        : `${matches.length} ${matches.length === 1 ? "match" : "matches"}`;

  return (
    <div
      className="absolute right-3 top-3 z-40 w-[min(440px,calc(100%-1.5rem))] rounded-xl border border-border bg-popover p-3 text-popover-foreground shadow-xl"
      role="search"
      aria-label="Find and replace"
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.stopPropagation();
          onClose();
        } else if (event.key === "Enter") {
          event.preventDefault();
          event.stopPropagation();
          if (event.shiftKey) handlePrevious();
          else handleNext();
        }
      }}
    >
      <div className="flex items-center gap-1.5">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Find in document"
            aria-label="Find in document"
            className="h-9 w-full rounded-lg border border-input bg-background pl-8 pr-2 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25"
          />
        </div>
        <span
          className="w-24 shrink-0 text-right text-xs tabular-nums text-muted-foreground"
          aria-live="polite"
        >
          {label}
        </span>
        <IconButton
          label="Previous match (Shift+Enter)"
          onClick={handlePrevious}
          disabled={!query || matches.length === 0}
        >
          <ChevronUp className="h-4 w-4" />
        </IconButton>
        <IconButton
          label="Next match (Enter)"
          onClick={handleNext}
          disabled={!query || matches.length === 0}
        >
          <ChevronDown className="h-4 w-4" />
        </IconButton>
        <IconButton label="Close find bar (Esc)" onClick={onClose}>
          <X className="h-4 w-4" />
        </IconButton>
      </div>

      {showReplace ? (
        <div className="mt-2 flex items-center gap-1.5">
          <div className="relative min-w-0 flex-1">
            <Replace className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={replacement}
              onChange={(event) => setReplacement(event.target.value)}
              placeholder="Replace with"
              aria-label="Replace with"
              className="h-9 w-full rounded-lg border border-input bg-background pl-8 pr-2 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25"
            />
          </div>
          <button
            type="button"
            onClick={handleReplace}
            disabled={!query || matches.length === 0}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border px-2.5 text-xs font-medium transition-colors hover:bg-accent disabled:pointer-events-none disabled:opacity-40"
          >
            <Replace className="h-3.5 w-3.5" /> Replace
          </button>
          <button
            type="button"
            onClick={handleReplaceAll}
            disabled={!query || matches.length === 0}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-2.5 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:pointer-events-none disabled:opacity-40"
          >
            <ReplaceAll className="h-3.5 w-3.5" /> All
          </button>
        </div>
      ) : null}

      <div className="mt-2 flex items-center gap-1">
        <IconButton
          label="Match case"
          active={caseSensitive}
          onClick={() => setCaseSensitive((value) => !value)}
        >
          <CaseSensitive className="h-4 w-4" />
        </IconButton>
        <button
          type="button"
          aria-pressed={wholeWord}
          onClick={() => setWholeWord((value) => !value)}
          title="Match whole word"
          className={cn(
            "h-8 rounded-lg px-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
            wholeWord && "bg-primary/10 text-primary",
          )}
        >
          Whole word
        </button>
        <button
          type="button"
          onClick={() => setShowReplace((value) => !value)}
          className="ml-auto h-8 rounded-lg px-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          {showReplace ? "Hide replace" : "Show replace"}
        </button>
      </div>
    </div>
  );
}
