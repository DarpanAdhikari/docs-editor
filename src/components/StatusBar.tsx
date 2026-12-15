import { BookOpen, Clock3, Minus, Plus, SpellCheck, Type } from "lucide-react";
import type { SpellcheckStatus } from "@/editor/spellcheck";
import type { DocumentStats, SelectionStats } from "@/editor/stats";
import { type PageSettings, pageSizeLabel } from "@/lib/document";
import { cn } from "@/lib/utils";
import { Tooltip } from "./ui/tooltip";

export interface StatusBarProps {
  stats: DocumentStats;
  selection: SelectionStats | null;
  pageSettings: PageSettings;
  spellcheckEnabled: boolean;
  spellcheckStatus: SpellcheckStatus;
  invalidCount: number;
  zoom: number;
  onZoomChange: (zoom: number) => void;
  onToggleSpellcheck: () => void;
  onOpenDictionary: () => void;
  onOpenOutline: () => void;
}

function StatusItem({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-1 whitespace-nowrap", className)}>
      {children}
    </span>
  );
}

export function StatusBar(props: StatusBarProps) {
  const {
    stats,
    selection,
    pageSettings,
    spellcheckEnabled,
    spellcheckStatus,
    invalidCount,
    zoom,
    onZoomChange,
    onToggleSpellcheck,
    onOpenDictionary,
    onOpenOutline,
  } = props;

  const spellingLabel = !spellcheckEnabled
    ? "Spell check off"
    : spellcheckStatus === "loading"
      ? "Checking Nepali…"
      : spellcheckStatus === "error"
        ? "Spell check unavailable"
        : invalidCount > 0
          ? `${invalidCount} ${invalidCount === 1 ? "word" : "words"} to review`
          : "Nepali spell check";

  return (
    <footer className="flex h-8 shrink-0 items-center gap-3 overflow-x-auto border-t border-border bg-card px-3 text-[11px] text-muted-foreground">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        {selection ? (
          <StatusItem className="text-foreground">
            <Type className="h-3 w-3" />
            <span className="tabular-nums">
              {selection.words.toLocaleString()} selected {selection.words === 1 ? "word" : "words"}
            </span>
            <span className="text-muted-foreground">
              · {selection.characters.toLocaleString()} chars
            </span>
          </StatusItem>
        ) : (
          <>
            <StatusItem>
              <span className="tabular-nums font-medium text-foreground">
                {stats.words.toLocaleString()}
              </span>
              {stats.words === 1 ? "word" : "words"}
            </StatusItem>
            <StatusItem className="hidden sm:inline-flex">
              <span className="tabular-nums">{stats.characters.toLocaleString()}</span> characters
            </StatusItem>
            <StatusItem className="hidden md:inline-flex">
              <Clock3 className="h-3 w-3" />
              {stats.readingMinutes === 0 ? "0 min read" : `${stats.readingMinutes} min read`}
            </StatusItem>
          </>
        )}
        <button
          type="button"
          onClick={onOpenOutline}
          className="hidden shrink-0 items-center gap-1 rounded px-1 py-0.5 transition-colors hover:bg-accent hover:text-foreground lg:inline-flex"
          aria-label="Open outline"
        >
          <span className="text-muted-foreground">Outline</span>
          <span className="tabular-nums">{stats.headings}</span>
        </button>
      </div>

      <div className="flex shrink-0 items-center gap-2.5">
        <button
          type="button"
          onClick={onToggleSpellcheck}
          title={spellcheckEnabled ? "Disable Nepali spell check" : "Enable Nepali spell check"}
          aria-label={spellingLabel}
          className="inline-flex items-center gap-1 rounded px-1 py-0.5 transition-colors hover:bg-accent hover:text-foreground"
        >
          <span className="relative inline-flex">
            <SpellCheck className="h-3.5 w-3.5" />
            <span
              aria-hidden="true"
              className={cn(
                "absolute -right-0.5 -top-0.5 h-1.5 w-1.5 rounded-full",
                !spellcheckEnabled
                  ? "bg-slate-400"
                  : spellcheckStatus === "loading"
                    ? "animate-pulse bg-amber-500"
                    : spellcheckStatus === "error"
                      ? "bg-destructive"
                      : invalidCount > 0
                        ? "bg-amber-500"
                        : "bg-emerald-500",
              )}
            />
          </span>
          <span className="hidden max-w-[160px] truncate md:inline">{spellingLabel}</span>
        </button>

        <button
          type="button"
          onClick={onOpenDictionary}
          className="hidden items-center gap-1 rounded px-1 py-0.5 transition-colors hover:bg-accent hover:text-foreground sm:inline-flex"
          aria-label="Open Nepali dictionary"
        >
          <BookOpen className="h-3.5 w-3.5" />
          <span>Dictionary</span>
        </button>

        <span className="hidden h-3 w-px bg-border sm:block" aria-hidden="true" />

        <div className="hidden items-center gap-0.5 sm:flex">
          <Tooltip content="Zoom out">
            <button
              type="button"
              onClick={() => onZoomChange(Math.max(50, zoom - 10))}
              disabled={zoom <= 50}
              aria-label="Zoom out"
              className="inline-flex h-5 w-5 items-center justify-center rounded transition-colors hover:bg-accent hover:text-foreground disabled:opacity-40"
            >
              <Minus className="h-3 w-3" />
            </button>
          </Tooltip>
          <button
            type="button"
            onClick={() => onZoomChange(100)}
            aria-label="Reset zoom to 100 percent"
            className="min-w-[34px] rounded px-1 py-0.5 text-center tabular-nums transition-colors hover:bg-accent hover:text-foreground"
          >
            {zoom}%
          </button>
          <Tooltip content="Zoom in">
            <button
              type="button"
              onClick={() => onZoomChange(Math.min(200, zoom + 10))}
              disabled={zoom >= 200}
              aria-label="Zoom in"
              className="inline-flex h-5 w-5 items-center justify-center rounded transition-colors hover:bg-accent hover:text-foreground disabled:opacity-40"
            >
              <Plus className="h-3 w-3" />
            </button>
          </Tooltip>
        </div>

        <span className="h-3 w-px bg-border" aria-hidden="true" />

        <button
          type="button"
          onClick={() => onZoomChange(100)}
          className="inline-flex items-center gap-1 rounded px-1 py-0.5 tabular-nums transition-colors hover:bg-accent hover:text-foreground"
          aria-label={`Page size ${pageSizeLabel(pageSettings)}. Click to reset zoom.`}
        >
          {pageSizeLabel(pageSettings)}
        </button>
      </div>
    </footer>
  );
}
