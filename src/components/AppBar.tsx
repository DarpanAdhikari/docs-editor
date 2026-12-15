import {
  AlertCircle,
  BookOpen,
  ChartColumn,
  ChevronDown,
  CloudCheck,
  Download,
  FileCode,
  FilePlus2,
  Info,
  Keyboard,
  LayoutTemplate,
  LoaderCircle,
  Mail,
  Maximize2,
  Minimize2,
  Monitor,
  Moon,
  MoreVertical,
  PanelLeft,
  Printer,
  Save,
  Settings2,
  Sun,
  Upload,
} from "lucide-react";
import { useEffect, useState } from "react";
import { type ThemeMode, useTheme } from "@/hooks/useTheme";
import { assetUrl, formatRelativeTime } from "@/lib/utils";
import { Button } from "./ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import { Tooltip } from "./ui/tooltip";

export type SaveStatus = "saved" | "saving" | "dirty" | "error";

export interface AppBarProps {
  title: string;
  onTitleChange: (title: string) => void;
  saveStatus: SaveStatus;
  lastSavedAt: number;
  sidebarOpen: boolean;
  focusMode: boolean;
  importing: boolean;
  onToggleSidebar: () => void;
  onToggleFocus: () => void;
  onNewDocument: () => void;
  onImport: () => void;
  onOpenTemplates: () => void;
  onSaveNow: () => void;
  onPrint: () => void;
  onOpenExport: () => void;
  onOpenPageSetup: () => void;
  onOpenFind: () => void;
  onOpenStats: () => void;
  onOpenHtml: () => void;
  onOpenShortcuts: () => void;
  onOpenDictionary: () => void;
  onOpenPreferences: () => void;
  onOpenAbout: () => void;
  onEmail: () => void;
}

const THEME_OPTIONS: Array<{ value: ThemeMode; label: string; icon: typeof Sun }> = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
];

function SaveIndicator({
  status,
  lastSavedAt,
  onRetry,
}: {
  status: SaveStatus;
  lastSavedAt: number;
  onRetry: () => void;
}) {
  const [, setClock] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => setClock((value) => value + 1), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  if (status === "saving") {
    return (
      <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
        <LoaderCircle className="h-3 w-3 animate-spin" aria-hidden="true" />
        Saving…
      </span>
    );
  }

  if (status === "error") {
    return (
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex items-center gap-1.5 rounded text-[11px] font-medium text-destructive transition-colors hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
      >
        <AlertCircle className="h-3 w-3" aria-hidden="true" />
        Save failed · Retry
      </button>
    );
  }

  if (status === "dirty") {
    return (
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex items-center gap-1.5 rounded text-[11px] font-medium text-amber-600 transition-colors hover:underline dark:text-amber-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
      >
        <CloudCheck className="h-3 w-3" aria-hidden="true" />
        Unsaved changes
      </button>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
      <CloudCheck className="h-3 w-3 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
      Saved {lastSavedAt ? formatRelativeTime(lastSavedAt) : "on this device"}
    </span>
  );
}

export function AppBar(props: AppBarProps) {
  const { theme, setTheme } = useTheme();
  const {
    title,
    onTitleChange,
    saveStatus,
    lastSavedAt,
    sidebarOpen,
    focusMode,
    importing,
    onToggleSidebar,
    onToggleFocus,
    onNewDocument,
    onImport,
    onOpenTemplates,
    onSaveNow,
    onPrint,
    onOpenExport,
    onOpenPageSetup,
    onOpenFind,
    onOpenStats,
    onOpenHtml,
    onOpenShortcuts,
    onOpenDictionary,
    onOpenPreferences,
    onOpenAbout,
    onEmail,
  } = props;
  const ActiveThemeIcon = theme === "dark" ? Moon : theme === "light" ? Sun : Monitor;

  return (
    <header className="z-30 flex h-14 shrink-0 items-center gap-2 border-b border-border bg-card/95 px-2 shadow-sm backdrop-blur supports-[backdrop-filter]:bg-card/80 sm:px-3">
      {!focusMode ? (
        <Tooltip content={sidebarOpen ? "Hide library" : "Show library"}>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={onToggleSidebar}
            aria-label={sidebarOpen ? "Hide document library" : "Show document library"}
            aria-pressed={sidebarOpen}
            className="inline-flex"
          >
            <PanelLeft className="h-4 w-4" />
          </Button>
        </Tooltip>
      ) : null}

      <button
        type="button"
        onClick={onOpenAbout}
        className="flex shrink-0 items-center gap-2 rounded-lg px-1 py-1 transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
        aria-label="About Mero Document"
      >
        <img
          src={assetUrl("logo-mark.png")}
          alt=""
          className="h-8 w-8 rounded-lg object-contain shadow-sm"
          width={32}
          height={32}
        />
        <span className="hidden text-sm font-semibold tracking-tight text-foreground sm:block">
          Mero <span className="text-primary">Document</span>
        </span>
      </button>

      <span className="hidden h-6 w-px shrink-0 bg-border sm:block" aria-hidden="true" />

      <div className="flex min-w-0 flex-1 flex-col justify-center">
        <input
          value={title}
          onChange={(event) => onTitleChange(event.target.value.slice(0, 200))}
          onBlur={() => {
            if (!title.trim()) onTitleChange("Untitled document");
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") event.currentTarget.blur();
          }}
          placeholder="Untitled document"
          aria-label="Document title"
          spellCheck={false}
          autoComplete="off"
          className="h-6 w-full min-w-0 truncate rounded border border-transparent bg-transparent px-1.5 text-sm font-semibold text-foreground outline-none transition-colors placeholder:font-normal placeholder:text-muted-foreground/70 hover:border-border focus:border-ring focus:bg-background focus:ring-2 focus:ring-ring/20"
        />
        <div className="px-1.5">
          <SaveIndicator status={saveStatus} lastSavedAt={lastSavedAt} onRetry={onSaveNow} />
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
        {!focusMode ? (
          <>
            <Tooltip content="Find and replace (Ctrl/⌘ F)">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={onOpenFind}
                aria-label="Find and replace"
                className="hidden sm:inline-flex"
              >
                <span className="text-[13px] font-semibold">Aa</span>
              </Button>
            </Tooltip>

            <DropdownMenu>
              <Tooltip content="More actions">
                <DropdownMenuTrigger asChild>
                  <Button type="button" variant="ghost" size="icon-sm" aria-label="More actions">
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
              </Tooltip>
              <DropdownMenuContent align="end" className="w-60">
                <DropdownMenuLabel>Document</DropdownMenuLabel>
                <DropdownMenuItem onSelect={onNewDocument}>
                  <FilePlus2 className="h-4 w-4" /> New document
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={onImport} disabled={importing}>
                  {importing ? (
                    <LoaderCircle className="h-4 w-4 animate-spin" />
                  ) : (
                    <Upload className="h-4 w-4" />
                  )}
                  Import file…
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={onOpenTemplates}>
                  <LayoutTemplate className="h-4 w-4" /> Templates
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={onSaveNow}>
                  <Save className="h-4 w-4" /> Save now
                  <span className="ml-auto text-[11px] text-muted-foreground">Ctrl S</span>
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={onOpenExport}>
                  <Download className="h-4 w-4" /> Export…
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={onPrint}>
                  <Printer className="h-4 w-4" /> Print
                  <span className="ml-auto text-[11px] text-muted-foreground">Ctrl P</span>
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={onEmail}>
                  <Mail className="h-4 w-4" /> Email document
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={onOpenPageSetup}>
                  <Settings2 className="h-4 w-4" /> Page setup
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuLabel>Tools</DropdownMenuLabel>
                <DropdownMenuItem onSelect={onOpenStats}>
                  <ChartColumn className="h-4 w-4" /> Document statistics
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={onOpenHtml}>
                  <FileCode className="h-4 w-4" /> View HTML
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={onOpenDictionary}>
                  <BookOpen className="h-4 w-4" /> Nepali dictionary
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={onOpenPreferences}>
                  <Settings2 className="h-4 w-4" /> Preferences
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={onOpenShortcuts}>
                  <Keyboard className="h-4 w-4" /> Keyboard shortcuts
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={onOpenAbout}>
                  <Info className="h-4 w-4" /> About Mero Document
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <DropdownMenu>
              <Tooltip content={`Theme: ${theme}`}>
                <DropdownMenuTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Theme: ${theme}`}
                  >
                    <ActiveThemeIcon className="h-4 w-4" />
                    <ChevronDown className="hidden h-3 w-3 sm:block" />
                  </Button>
                </DropdownMenuTrigger>
              </Tooltip>
              <DropdownMenuContent align="end" className="w-44">
                <DropdownMenuLabel>Appearance</DropdownMenuLabel>
                <DropdownMenuRadioGroup
                  value={theme}
                  onValueChange={(value) => setTheme(value as ThemeMode)}
                >
                  {THEME_OPTIONS.map((option) => {
                    const Icon = option.icon;
                    return (
                      <DropdownMenuRadioItem key={option.value} value={option.value}>
                        <Icon className="h-4 w-4" /> {option.label}
                      </DropdownMenuRadioItem>
                    );
                  })}
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>

            <Tooltip content="Focus mode (Ctrl/⌘ Shift F)">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={onToggleFocus}
                aria-label="Enter focus mode"
                className="hidden sm:inline-flex"
              >
                <Maximize2 className="h-4 w-4" />
              </Button>
            </Tooltip>

            <Button
              type="button"
              onClick={onOpenExport}
              className="ml-0.5 h-8 px-2.5 text-xs sm:px-3"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Export</span>
            </Button>
          </>
        ) : (
          <Button type="button" variant="outline" size="sm" onClick={onToggleFocus}>
            <Minimize2 className="h-4 w-4" />
            Exit focus
          </Button>
        )}
      </div>
    </header>
  );
}
