import {
  BookOpen,
  Clock,
  Copy,
  FilePlus2,
  FileText,
  LayoutTemplate,
  List,
  MoreHorizontal,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import type { OutlineItem } from "@/editor/outline";
import type { DocumentMeta } from "@/lib/document";
import { cn, formatRelativeTime } from "@/lib/utils";
import { Button } from "./ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { Tooltip } from "./ui/tooltip";

export interface SidebarProps {
  open: boolean;
  docs: DocumentMeta[];
  activeId: string | null;
  outline: OutlineItem[];
  onClose: () => void;
  onNewDocument: () => void;
  onOpenDocument: (id: string) => void;
  onDuplicateDocument: (meta: DocumentMeta) => void;
  onDeleteDocument: (meta: DocumentMeta) => void;
  onImport: () => void;
  onOpenTemplates: () => void;
  onOpenDictionary: () => void;
  onSelectOutline: (item: OutlineItem) => void;
}

function DocumentRow({
  meta,
  active,
  onOpen,
  onDuplicate,
  onDelete,
}: {
  meta: DocumentMeta;
  active: boolean;
  onOpen: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}) {
  return (
    <div
      className={cn(
        "group relative flex items-stretch rounded-lg transition-colors",
        active ? "bg-primary/10" : "hover:bg-accent/70",
      )}
    >
      {active ? (
        <span
          aria-hidden="true"
          className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-primary"
        />
      ) : null}
      <button
        type="button"
        onClick={onOpen}
        aria-current={active ? "page" : undefined}
        className="flex min-w-0 flex-1 items-start gap-2.5 rounded-lg px-2.5 py-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
      >
        <span
          className={cn(
            "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md",
            active
              ? "bg-primary text-primary-foreground"
              : "bg-muted text-muted-foreground group-hover:bg-card",
          )}
        >
          <FileText className="h-3.5 w-3.5" />
        </span>
        <span className="min-w-0 flex-1">
          <span
            className={cn(
              "block truncate text-[13px] font-medium",
              active ? "text-primary" : "text-foreground",
            )}
          >
            {meta.title}
          </span>
          <span className="mt-0.5 flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <Clock className="h-2.5 w-2.5 shrink-0" />
            <span className="truncate">
              {formatRelativeTime(meta.updatedAt)} · {meta.wordCount.toLocaleString()}{" "}
              {meta.wordCount === 1 ? "word" : "words"}
            </span>
          </span>
        </span>
      </button>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label={`Actions for ${meta.title}`}
            className="my-2 mr-1 inline-flex h-7 w-6 shrink-0 items-center justify-center rounded-md text-muted-foreground opacity-0 transition-opacity hover:bg-accent hover:text-foreground focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 group-hover:opacity-100 data-[state=open]:opacity-100"
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          <DropdownMenuItem onSelect={onDuplicate}>
            <Copy className="h-4 w-4" /> Duplicate
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onSelect={onDelete}
            className="text-destructive data-[highlighted]:text-destructive"
          >
            <Trash2 className="h-4 w-4" /> Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

export function Sidebar({
  open,
  docs,
  activeId,
  outline,
  onClose,
  onNewDocument,
  onOpenDocument,
  onDuplicateDocument,
  onDeleteDocument,
  onImport,
  onOpenTemplates,
  onOpenDictionary,
  onSelectOutline,
}: SidebarProps) {
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState("documents");

  const filteredDocs = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase();
    if (!needle) return docs;
    return docs.filter(
      (doc) =>
        doc.title.toLocaleLowerCase().includes(needle) ||
        doc.excerpt.toLocaleLowerCase().includes(needle),
    );
  }, [docs, query]);

  const flatOutline = useMemo(() => {
    // Keep outline buttons readable when a document starts at a deep level.
    const minimum = outline.reduce((min, item) => Math.min(min, item.level), 6);
    return outline.map((item) => ({ ...item, depth: Math.max(0, item.level - minimum) }));
  }, [outline]);

  return (
    <aside
      aria-label="Document library and outline"
      aria-hidden={!open}
      inert={!open}
      className={cn(
        "fixed bottom-0 left-0 top-14 z-40 flex w-[286px] shrink-0 flex-col border-r border-border bg-sidebar transition-transform duration-200 ease-out lg:static lg:top-0 lg:z-auto lg:h-full lg:translate-x-0",
        open ? "translate-x-0" : "-translate-x-full lg:hidden",
      )}
    >
      <div className="flex items-center justify-between gap-2 px-3 pb-2 pt-3">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold tracking-tight text-sidebar-foreground">
            Workspace
          </h2>
          <p className="text-[11px] text-muted-foreground">Saved privately on this device</p>
        </div>
        <div className="flex items-center gap-0.5">
          <Tooltip content="New document">
            <Button
              type="button"
              size="icon-sm"
              variant="ghost"
              onClick={onNewDocument}
              aria-label="New document"
            >
              <FilePlus2 className="h-4 w-4" />
            </Button>
          </Tooltip>
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            onClick={onClose}
            aria-label="Close library"
            className="lg:hidden"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="px-3 pb-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search documents"
            aria-label="Search documents"
            className="h-8 w-full rounded-lg border border-input bg-background pl-8 pr-7 text-xs outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground"
            >
              <X className="h-3 w-3" />
            </button>
          ) : null}
        </div>
      </div>

      <Tabs value={tab} onValueChange={setTab} className="flex min-h-0 flex-1 flex-col">
        <div className="px-3 pb-1">
          <TabsList className="w-full">
            <TabsTrigger value="documents" className="flex-1">
              <FileText className="h-3.5 w-3.5" />
              Documents
              <span className="ml-0.5 rounded-full bg-foreground/10 px-1.5 text-[10px] tabular-nums">
                {docs.length}
              </span>
            </TabsTrigger>
            <TabsTrigger value="outline" className="flex-1">
              <List className="h-3.5 w-3.5" />
              Outline
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent
          value="documents"
          className="thin-scrollbar min-h-0 flex-1 overflow-y-auto px-2 pb-2 data-[state=inactive]:hidden"
        >
          {filteredDocs.length === 0 ? (
            <div className="px-2 py-8 text-center">
              <FileText className="mx-auto h-8 w-8 text-muted-foreground/50" />
              <p className="mt-2 text-xs font-medium text-foreground">
                {query ? "No matching documents" : "No documents yet"}
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                {query
                  ? "Try a different search term."
                  : "Create a blank document or start from a template."}
              </p>
            </div>
          ) : (
            <div className="space-y-0.5 pt-1">
              {filteredDocs.map((meta) => (
                <DocumentRow
                  key={meta.id}
                  meta={meta}
                  active={meta.id === activeId}
                  onOpen={() => onOpenDocument(meta.id)}
                  onDuplicate={() => onDuplicateDocument(meta)}
                  onDelete={() => onDeleteDocument(meta)}
                />
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent
          value="outline"
          className="thin-scrollbar min-h-0 flex-1 overflow-y-auto px-2 pb-2 data-[state=inactive]:hidden"
        >
          {flatOutline.length === 0 ? (
            <div className="px-2 py-8 text-center">
              <List className="mx-auto h-8 w-8 text-muted-foreground/50" />
              <p className="mt-2 text-xs font-medium text-foreground">No headings yet</p>
              <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                Style text as Heading 1–6 and it will appear here for quick navigation.
              </p>
            </div>
          ) : (
            <div className="space-y-0.5 pt-1">
              {flatOutline.map((item) => (
                <button
                  key={`${item.pos}-${item.text}`}
                  type="button"
                  onClick={() => onSelectOutline(item)}
                  className="flex w-full items-start gap-1 rounded-md py-1.5 pr-2 text-left text-xs leading-snug text-sidebar-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
                  style={{ paddingLeft: `${8 + item.depth * 12}px` }}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "mt-1 h-1 w-1 shrink-0 rounded-full",
                      item.level === 1 ? "bg-primary" : "bg-muted-foreground/50",
                    )}
                  />
                  <span
                    className={cn("min-w-0 flex-1 truncate", item.level === 1 && "font-medium")}
                  >
                    {item.text}
                  </span>
                </button>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      <div className="mt-auto space-y-2 border-t border-border/70 p-3">
        <div className="grid grid-cols-2 gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onImport}
            className="px-2 text-[11px]"
          >
            <Upload className="h-3.5 w-3.5" /> Import
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onOpenTemplates}
            className="px-2 text-[11px]"
          >
            <LayoutTemplate className="h-3.5 w-3.5" /> Templates
          </Button>
        </div>
        <div className="flex items-center gap-1.5 px-1 text-[10px] text-muted-foreground">
          <ShieldCheck className="h-3 w-3 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <span className="truncate">Private · works offline</span>
          <button
            type="button"
            onClick={onOpenDictionary}
            className="ml-auto inline-flex shrink-0 items-center gap-1 rounded px-1 py-0.5 hover:bg-accent hover:text-foreground"
          >
            <BookOpen className="h-3 w-3" /> Dictionary
          </button>
        </div>
      </div>
    </aside>
  );
}
