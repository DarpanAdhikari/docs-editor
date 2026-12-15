import type { Editor } from "@tiptap/core";
import { EditorContent, useEditor } from "@tiptap/react";
import { AlertTriangle, Loader2, MonitorDown } from "lucide-react";
import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { AppBar, type SaveStatus } from "@/components/AppBar";
import { AboutDialog, PreferencesDialog } from "@/components/AppDialogs";
import { ChartDialog } from "@/components/ChartDialog";
import { DictionaryDialog } from "@/components/DictionaryDialog";
import { DrawingDialog } from "@/components/DrawingDialog";
import { ExportDialog } from "@/components/ExportDialog";
import { FindReplaceBar } from "@/components/FindReplaceBar";
import { ImageDialog } from "@/components/ImageDialog";
import { HtmlDialog, StatisticsDialog } from "@/components/InfoDialogs";
import { LinkDialog } from "@/components/LinkDialog";
import { PageSetupDialog } from "@/components/PageSetupDialog";
import { ShortcutsDialog } from "@/components/ShortcutsDialog";
import { Sidebar } from "@/components/Sidebar";
import { SpellSuggestionPopover } from "@/components/SpellSuggestionPopover";
import { StatusBar } from "@/components/StatusBar";
import { TemplateGallery } from "@/components/TemplateGallery";
import { Toolbar } from "@/components/Toolbar";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { VoiceTypingDialog } from "@/components/VoiceTypingDialog";
import { insertImages, saveSelection } from "@/editor/commands";
import { createExtensions } from "@/editor/extensions";
import { getOutline, type OutlineItem } from "@/editor/outline";
import { htmlToDocument } from "@/editor/parse";
import type { SpellcheckStatus } from "@/editor/spellcheck";
import {
  computeDocumentStats,
  computeSelectionStats,
  type DocumentStats,
  type SelectionStats,
} from "@/editor/stats";
import type { DocumentTemplate } from "@/editor/templates";
import { useDocumentLibrary } from "@/hooks/useDocumentLibrary";
import { usePersonalWords } from "@/hooks/usePersonalWords";
import { usePreferences } from "@/hooks/usePreferences";
import { type ChartSpec, parseChartSpec } from "@/lib/charts";
import {
  DEFAULT_PAGE_SETTINGS,
  type DocumentMeta,
  type DocumentRecord,
  documentCssVariables,
  emptyDocumentContent,
  normalizePageSettings,
  type PageSettings,
  pageSizeLabel,
} from "@/lib/document";
import { prepareImageFile } from "@/lib/images";
import { importFile } from "@/lib/import";
import { normalizeNepaliWord } from "@/lib/nepali";
import { printDocument } from "@/lib/print";
import { assetUrl, formatRelativeTime } from "@/lib/utils";

interface ChartEditState {
  position: number;
  spec: ChartSpec;
}

interface DrawingEditState {
  position: number;
  src: string;
}

function LoadingScreen() {
  return (
    <div className="editor-backdrop flex h-dvh flex-col items-center justify-center gap-5 bg-background">
      <img
        src={assetUrl("logo-mark.png")}
        alt="Mero Document"
        width={64}
        height={64}
        className="h-16 w-16 rounded-2xl object-contain shadow-lg"
      />
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" />
        Opening your workspace…
      </div>
      <p className="max-w-xs text-center text-xs leading-relaxed text-muted-foreground/80">
        Loading documents from this device. Your work is stored locally and never uploaded.
      </p>
    </div>
  );
}

export default function App() {
  const library = useDocumentLibrary();
  const { preferences, updatePreferences } = usePreferences();
  const { personalWords, addPersonalWord, removePersonalWord } = usePersonalWords();

  const [title, setTitle] = useState("Untitled document");
  const [pageSettings, setPageSettings] = useState<PageSettings>(DEFAULT_PAGE_SETTINGS);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("saved");
  const [lastSavedAt, setLastSavedAt] = useState(0);
  const [stats, setStats] = useState<DocumentStats>({
    words: 0,
    characters: 0,
    readingMinutes: 0,
    paragraphs: 0,
    headings: 0,
    images: 0,
    tables: 0,
    links: 0,
  });
  const [outline, setOutline] = useState<OutlineItem[]>([]);
  const [selectionStats, setSelectionStats] = useState<SelectionStats | null>(null);
  const [spellcheckStatus, setSpellcheckStatus] = useState<SpellcheckStatus>("idle");
  const [invalidWords, setInvalidWords] = useState<string[]>([]);

  const [sidebarOpen, setSidebarOpen] = useState(() => {
    if (typeof window === "undefined") return true;
    return window.matchMedia("(min-width: 1024px)").matches;
  });
  const [focusMode, setFocusMode] = useState(false);
  const [findOpen, setFindOpen] = useState(false);
  const [linkOpen, setLinkOpen] = useState(false);
  const [imageOpen, setImageOpen] = useState(false);
  const [chartOpen, setChartOpen] = useState(false);
  const [chartEdit, setChartEdit] = useState<ChartEditState | null>(null);
  const [drawingOpen, setDrawingOpen] = useState(false);
  const [drawingEdit, setDrawingEdit] = useState<DrawingEditState | null>(null);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [pageSetupOpen, setPageSetupOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [statsOpen, setStatsOpen] = useState(false);
  const [htmlOpen, setHtmlOpen] = useState(false);
  const [dictionaryOpen, setDictionaryOpen] = useState(false);
  const [dictionaryWord, setDictionaryWord] = useState("");
  const [preferencesOpen, setPreferencesOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [importing, setImporting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<DocumentMeta | null>(null);

  const sheetRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const editorRef = useRef<Editor | null>(null);
  const hydratedIdRef = useRef<string | null>(null);
  const dirtyRef = useRef(false);
  const saveTimerRef = useRef<number | undefined>(undefined);
  const statsTimerRef = useRef<number | undefined>(undefined);
  const saveTokenRef = useRef(0);
  const autoSaveDelayRef = useRef(preferences.autoSaveDelay);
  autoSaveDelayRef.current = preferences.autoSaveDelay;
  const stateRef = useRef<{
    title: string;
    pageSettings: PageSettings;
    doc: DocumentRecord | null;
  }>({ title: "Untitled document", pageSettings: DEFAULT_PAGE_SETTINGS, doc: null });

  const refreshStats = useCallback((current: Editor) => {
    if (current.isDestroyed) return;
    setStats(computeDocumentStats(current.getJSON()));
    setOutline(getOutline(current.state.doc));
  }, []);

  const scheduleStats = useCallback(
    (current: Editor) => {
      if (statsTimerRef.current !== undefined) window.clearTimeout(statsTimerRef.current);
      statsTimerRef.current = window.setTimeout(() => {
        statsTimerRef.current = undefined;
        if (!current.isDestroyed) refreshStats(current);
      }, 220);
    },
    [refreshStats],
  );

  const flushSave = useCallback(
    async (options?: { toastOnSuccess?: boolean }) => {
      const current = editorRef.current;
      const doc = stateRef.current.doc;
      if (!current || current.isDestroyed || !doc) return;
      if (saveTimerRef.current !== undefined) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = undefined;
      }
      const token = ++saveTokenRef.current;
      dirtyRef.current = false;
      setSaveStatus("saving");
      try {
        const record: DocumentRecord = {
          ...doc,
          title: (stateRef.current.title || "").trim().slice(0, 200) || "Untitled document",
          content: current.getJSON(),
          pageSettings: stateRef.current.pageSettings,
          updatedAt: Date.now(),
        };
        stateRef.current.doc = record;
        const meta = await library.saveDocument(record);
        if (token !== saveTokenRef.current) return;
        setLastSavedAt(meta.updatedAt);
        setSaveStatus(dirtyRef.current ? "dirty" : "saved");
        if (options?.toastOnSuccess) toast.success("Document saved");
      } catch (error) {
        console.error(error);
        setSaveStatus("error");
        if (options?.toastOnSuccess) {
          toast.error("Could not save the document", {
            description:
              error instanceof Error ? error.message : "Check that browser storage is available.",
          });
        }
      }
    },
    [library],
  );

  const markDirty = useCallback(() => {
    dirtyRef.current = true;
    setSaveStatus((previous) => (previous === "saving" ? previous : "dirty"));
    if (saveTimerRef.current !== undefined) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => {
      saveTimerRef.current = undefined;
      void flushSave();
    }, autoSaveDelayRef.current);
  }, [flushSave]);

  const initialPreferences = useRef(preferences);
  const initialPersonalWords = useRef(personalWords);

  const extensions = useMemo(
    () =>
      createExtensions({
        placeholder: "Start writing… Use the toolbar above or press “/” for ideas.",
        spellcheckEnabled: initialPreferences.current.spellcheckEnabled,
        personalWords: initialPersonalWords.current,
        onSpellcheckStatus: setSpellcheckStatus,
        onSpellcheckInvalid: setInvalidWords,
      }),
    [],
  );

  const editor = useEditor({
    extensions,
    content: emptyDocumentContent(),
    immediatelyRender: true,
    editorProps: {
      attributes: {
        class: "tiptap",
        spellcheck: "false",
        "aria-label": "Document content",
      },
      handlePaste(_view, event) {
        const files = Array.from(event.clipboardData?.files ?? []).filter((file) =>
          file.type.startsWith("image/"),
        );
        if (files.length === 0) return false;
        event.preventDefault();
        const current = editorRef.current;
        if (!current) return true;
        const selection = saveSelection(current);
        void (async () => {
          try {
            const inserted = [];
            for (const file of files) {
              const prepared = await prepareImageFile(file);
              const width = Math.min(800, prepared.width);
              inserted.push({
                src: prepared.src,
                alt: prepared.alt || "Pasted image",
                width,
                height: Math.round(prepared.height * (width / prepared.width)),
              });
            }
            insertImages(current, inserted, selection);
            toast.success(
              `Inserted ${inserted.length} ${inserted.length === 1 ? "image" : "images"}`,
            );
          } catch (error) {
            console.error(error);
            toast.error("That image could not be inserted", {
              description: error instanceof Error ? error.message : undefined,
            });
          }
        })();
        return true;
      },
      handleDoubleClick(view, _pos, event) {
        const target = event.target;
        if (!(target instanceof HTMLImageElement)) return false;
        const chart = target.getAttribute("data-chart");
        const drawing = target.getAttribute("data-drawing") === "true";
        if (!chart && !drawing) return false;
        let position: number;
        try {
          position = view.posAtDOM(target, 0);
        } catch {
          return false;
        }
        if (chart) {
          const spec = parseChartSpec(chart);
          if (!spec) return false;
          setChartEdit({ position, spec });
          setChartOpen(true);
          return true;
        }
        setDrawingEdit({ position, src: target.getAttribute("src") ?? "" });
        setDrawingOpen(true);
        return true;
      },
    },
    onUpdate: ({ editor: current }) => {
      markDirty();
      scheduleStats(current);
    },
    onSelectionUpdate: ({ editor: current }) => {
      if (!current.isDestroyed) setSelectionStats(computeSelectionStats(current));
    },
    onBlur: () => {
      setSelectionStats(null);
    },
    onCreate: ({ editor: current }) => {
      scheduleStats(current);
    },
  });

  useEffect(() => {
    editorRef.current = editor;
  }, [editor]);

  useEffect(() => {
    stateRef.current = {
      title,
      pageSettings,
      doc: library.activeDoc,
    };
  }, [title, pageSettings, library.activeDoc]);

  // Load the active document into the editor whenever the library switches documents.
  useEffect(() => {
    if (!editor || !library.activeDoc) return;
    if (hydratedIdRef.current === library.activeDoc.id) return;
    hydratedIdRef.current = library.activeDoc.id;
    dirtyRef.current = false;
    if (saveTimerRef.current !== undefined) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = undefined;
    }
    const doc = library.activeDoc;
    stateRef.current = { title: doc.title, pageSettings: doc.pageSettings, doc };
    setTitle(doc.title);
    setPageSettings(doc.pageSettings);
    setLastSavedAt(doc.updatedAt);
    setSaveStatus("saved");
    setSelectionStats(null);
    editor.commands.setContent(doc.content, { emitUpdate: false });
    refreshStats(editor);
    // Restore the scroll position to the top when a different document opens.
    if (sheetRef.current) {
      const scroller = sheetRef.current.closest(".editor-scroller");
      if (scroller instanceof HTMLElement) scroller.scrollTop = 0;
    }
  }, [editor, library.activeDoc, refreshStats]);

  // Keep the spell-check plugin in sync with preferences and personal words.
  useEffect(() => {
    if (!editor) return;
    editor.commands.setSpellcheckEnabled(preferences.spellcheckEnabled);
  }, [editor, preferences.spellcheckEnabled]);

  useEffect(() => {
    if (!editor) return;
    editor.commands.setSpellcheckPersonalWords(personalWords);
  }, [editor, personalWords]);

  useEffect(() => {
    document.title = `${title.trim() || "Untitled document"} - Mero Document`;
  }, [title]);

  useEffect(() => {
    if (saveStatus !== "dirty" && saveStatus !== "saving") return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [saveStatus]);

  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden" && dirtyRef.current) void flushSave();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => document.removeEventListener("visibilitychange", onVisibilityChange);
  }, [flushSave]);

  const closeSidebarOnMobile = () => {
    if (window.matchMedia("(min-width: 1024px)").matches) return;
    setSidebarOpen(false);
  };

  const handleTitleChange = (value: string) => {
    setTitle(value);
    markDirty();
  };

  const handlePageSettingsChange = (next: PageSettings) => {
    setPageSettings(next);
    markDirty();
  };

  const handleSaveNow = async () => {
    await flushSave({ toastOnSuccess: true });
  };

  const handleNewDocument = async () => {
    try {
      await flushSave();
      await library.createDocument();
      setFindOpen(false);
      closeSidebarOnMobile();
      toast.success("Blank document created");
    } catch (error) {
      console.error(error);
      toast.error("Could not create a document");
    }
  };

  const handleOpenDocument = async (id: string) => {
    if (id === library.activeDoc?.id) {
      closeSidebarOnMobile();
      return;
    }
    try {
      await flushSave();
      await library.openDocument(id);
      setFindOpen(false);
      closeSidebarOnMobile();
    } catch (error) {
      console.error(error);
      toast.error("Could not open that document");
    }
  };

  const handleDuplicateDocument = async (meta: DocumentMeta) => {
    try {
      await flushSave();
      const copy = await library.duplicateDocument(meta.id);
      await library.openDocument(copy.id);
      toast.success("Document duplicated");
      closeSidebarOnMobile();
    } catch (error) {
      console.error(error);
      toast.error("Could not duplicate that document");
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    const deletingActive = target.id === library.activeDoc?.id;
    try {
      if (deletingActive) {
        if (saveTimerRef.current !== undefined) {
          window.clearTimeout(saveTimerRef.current);
          saveTimerRef.current = undefined;
        }
        dirtyRef.current = false;
        hydratedIdRef.current = null;
      }
      await library.removeDocument(target.id);
      if (deletingActive) {
        const remaining = library.docs.filter((item) => item.id !== target.id);
        if (remaining.length > 0) await library.openDocument(remaining[0].id);
        else await library.createDocument();
      }
      toast.success("Document deleted");
    } catch (error) {
      console.error(error);
      toast.error("Could not delete that document");
    } finally {
      setDeleteTarget(null);
    }
  };

  const handleImportFiles = async (files: FileList | File[]) => {
    const list = Array.from(files);
    if (list.length === 0) return;
    setImporting(true);
    try {
      await flushSave();
      let importedCount = 0;
      const warnings: string[] = [];
      for (const file of list) {
        const imported = await importFile(file);
        await library.createDocument({
          title: imported.title,
          content: imported.content,
          pageSettings: imported.pageSettings ?? pageSettings,
        });
        importedCount += 1;
        warnings.push(...imported.warnings);
      }
      toast.success(
        importedCount === 1 ? "Document imported" : `${importedCount} documents imported`,
        warnings.length > 0
          ? { description: warnings.slice(0, 2).join(" "), duration: 7000 }
          : undefined,
      );
      closeSidebarOnMobile();
    } catch (error) {
      console.error(error);
      toast.error("Import failed", {
        description: error instanceof Error ? error.message : "Check the file and try again.",
      });
    } finally {
      setImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleUseTemplate = async (template: DocumentTemplate) => {
    try {
      await flushSave();
      const content = htmlToDocument(template.html);
      await library.createDocument({
        title: template.defaultTitle,
        content,
        pageSettings: normalizePageSettings({
          ...DEFAULT_PAGE_SETTINGS,
          ...template.pageSettings,
        }),
      });
      toast.success(`Started from “${template.name}”`);
      closeSidebarOnMobile();
    } catch (error) {
      console.error(error);
      toast.error("Could not open that template");
    }
  };

  const handlePrint = async () => {
    if (!editor) return;
    try {
      await printDocument({
        title: title.trim() || "Untitled document",
        html: editor.getHTML(),
        pageSettings,
      });
    } catch (error) {
      console.error(error);
      toast.error("Printing failed");
    }
  };

  const handleEmail = () => {
    if (!editor) return;
    const body = [
      editor.getText({ blockSeparator: "\n\n" }).slice(0, 1800),
      "",
      `- ${title.trim() || "Untitled document"}`,
      "Created with Mero Document",
    ].join("\n");
    window.location.href = `mailto:?subject=${encodeURIComponent(
      title.trim() || "Untitled document",
    )}&body=${encodeURIComponent(body)}`;
  };

  const handleToggleSpellcheck = () => {
    const next = !preferences.spellcheckEnabled;
    updatePreferences({ spellcheckEnabled: next });
    toast.success(next ? "Nepali spell check enabled" : "Nepali spell check disabled");
  };

  const handleAddPersonalWord = (raw: string) => {
    const word = normalizeNepaliWord(raw);
    if (!word) return;
    if (personalWords.includes(word)) {
      toast.info(`“${word}” is already in your personal words`);
      return;
    }
    addPersonalWord(word);
    toast.success(`Added “${word}” to personal words`);
  };

  const handleRemovePersonalWord = (word: string) => {
    removePersonalWord(word);
    toast.success(`Removed “${word}” from personal words`);
  };

  const handleZoomChange = (zoom: number) => {
    updatePreferences({ zoom });
  };

  const handleOpenDictionary = (word = "") => {
    setDictionaryWord(word);
    setDictionaryOpen(true);
  };

  const handleSelectOutline = (item: OutlineItem) => {
    if (!editor) return;
    editor
      .chain()
      .focus()
      .setTextSelection(item.pos + 1)
      .scrollIntoView()
      .run();
    closeSidebarOnMobile();
  };

  const handleToggleFocus = () => {
    setFocusMode((previous) => !previous);
    setSidebarOpen(false);
  };

  const openTemplates = () => setTemplatesOpen(true);

  // Global shortcuts: save, print, find, link, import and focus mode.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const mod = event.metaKey || event.ctrlKey;
      if (!mod) {
        if (event.key === "Escape" && !event.defaultPrevented) {
          if (focusMode) setFocusMode(false);
          else if (findOpen) setFindOpen(false);
        }
        return;
      }
      const key = event.key.toLowerCase();
      if (key === "s") {
        event.preventDefault();
        void handleSaveNow();
      } else if (key === "p") {
        event.preventDefault();
        void handlePrint();
      } else if (key === "f" && event.shiftKey) {
        event.preventDefault();
        handleToggleFocus();
      } else if (key === "f") {
        event.preventDefault();
        setFindOpen(true);
      } else if (key === "k") {
        event.preventDefault();
        setLinkOpen(true);
      } else if (key === "o") {
        event.preventDefault();
        fileInputRef.current?.click();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const pageStyle = useMemo(
    () => documentCssVariables(pageSettings) as CSSProperties,
    [pageSettings],
  );

  if (library.error) {
    return (
      <div className="flex h-dvh items-center justify-center bg-background p-6">
        <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 text-center shadow-xl">
          <AlertTriangle className="mx-auto h-10 w-10 text-amber-500" />
          <h1 className="mt-3 text-lg font-semibold text-foreground">
            Local storage is unavailable
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{library.error}</p>
          <Button type="button" className="mt-5" onClick={() => window.location.reload()}>
            <MonitorDown className="h-4 w-4" /> Reload the editor
          </Button>
        </div>
      </div>
    );
  }

  if (!library.ready || !library.activeDoc || !editor) return <LoadingScreen />;

  const activeDoc = library.activeDoc;
  const saveDescription =
    saveStatus === "saving"
      ? "Saving…"
      : saveStatus === "dirty"
        ? "Unsaved changes"
        : saveStatus === "error"
          ? "Save failed"
          : lastSavedAt
            ? `Saved ${formatRelativeTime(lastSavedAt)}`
            : "Saved on this device";

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-background">
      <AppBar
        title={title}
        onTitleChange={handleTitleChange}
        saveStatus={saveStatus}
        lastSavedAt={lastSavedAt}
        sidebarOpen={sidebarOpen}
        focusMode={focusMode}
        importing={importing}
        onToggleSidebar={() => setSidebarOpen((value) => !value)}
        onToggleFocus={handleToggleFocus}
        onNewDocument={() => void handleNewDocument()}
        onImport={() => fileInputRef.current?.click()}
        onOpenTemplates={openTemplates}
        onSaveNow={() => void handleSaveNow()}
        onPrint={() => void handlePrint()}
        onOpenExport={() => setExportOpen(true)}
        onOpenPageSetup={() => setPageSetupOpen(true)}
        onOpenFind={() => setFindOpen(true)}
        onOpenStats={() => setStatsOpen(true)}
        onOpenHtml={() => setHtmlOpen(true)}
        onOpenShortcuts={() => setShortcutsOpen(true)}
        onOpenDictionary={() => handleOpenDictionary()}
        onOpenPreferences={() => setPreferencesOpen(true)}
        onOpenAbout={() => setAboutOpen(true)}
        onEmail={handleEmail}
      />

      <div className="flex min-h-0 flex-1">
        {sidebarOpen ? (
          <button
            type="button"
            aria-label="Close document library"
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-x-0 bottom-0 top-14 z-30 bg-slate-950/40 backdrop-blur-[1px] lg:hidden"
          />
        ) : null}

        {!focusMode ? (
          <Sidebar
            open={sidebarOpen}
            docs={library.docs}
            activeId={activeDoc.id}
            outline={outline}
            onClose={() => setSidebarOpen(false)}
            onNewDocument={() => void handleNewDocument()}
            onOpenDocument={(id) => void handleOpenDocument(id)}
            onDuplicateDocument={(meta) => void handleDuplicateDocument(meta)}
            onDeleteDocument={(meta) => setDeleteTarget(meta)}
            onImport={() => fileInputRef.current?.click()}
            onOpenTemplates={openTemplates}
            onOpenDictionary={() => handleOpenDictionary()}
            onSelectOutline={handleSelectOutline}
          />
        ) : null}

        <main className="relative flex min-w-0 flex-1 flex-col">
          {!focusMode ? (
            <Toolbar
              editor={editor}
              findOpen={findOpen}
              onOpenFind={() => setFindOpen((value) => !value)}
              spellcheckEnabled={preferences.spellcheckEnabled}
              spellcheckStatus={spellcheckStatus}
              invalidCount={invalidWords.length}
              onToggleSpellcheck={handleToggleSpellcheck}
              onOpenDictionary={() => handleOpenDictionary()}
              onOpenPageSetup={() => setPageSetupOpen(true)}
              onOpenLink={() => setLinkOpen(true)}
              onOpenImage={() => setImageOpen(true)}
              onOpenChart={() => {
                setChartEdit(null);
                setChartOpen(true);
              }}
              onOpenDrawing={() => {
                setDrawingEdit(null);
                setDrawingOpen(true);
              }}
              onOpenVoice={() => setVoiceOpen(true)}
              onOpenStats={() => setStatsOpen(true)}
              onOpenHtml={() => setHtmlOpen(true)}
            />
          ) : null}

          <div className="relative min-h-0 flex-1">
            <FindReplaceBar editor={editor} open={findOpen} onClose={() => setFindOpen(false)} />
            <div className="editor-scroller editor-backdrop thin-scrollbar h-full overflow-auto">
              <div
                className="flex min-h-full w-full px-3 py-6 sm:px-6 lg:px-10 lg:py-8"
                style={{ justifyContent: "safe center", zoom: `${preferences.zoom}%` }}
              >
                <div
                  ref={sheetRef}
                  className="document-sheet self-start"
                  style={pageStyle}
                  role="document"
                  aria-label="Document page"
                >
                  <EditorContent editor={editor} />
                </div>
              </div>
            </div>
          </div>

          {!focusMode ? (
            <StatusBar
              stats={stats}
              selection={selectionStats}
              pageSettings={pageSettings}
              spellcheckEnabled={preferences.spellcheckEnabled}
              spellcheckStatus={spellcheckStatus}
              invalidCount={invalidWords.length}
              zoom={preferences.zoom}
              onZoomChange={handleZoomChange}
              onToggleSpellcheck={handleToggleSpellcheck}
              onOpenDictionary={() => handleOpenDictionary()}
              onOpenOutline={() => {
                setSidebarOpen(true);
              }}
            />
          ) : null}
        </main>
      </div>

      <div className="sr-only" aria-live="polite">
        {saveDescription}. {stats.words} words. {pageSizeLabel(pageSettings)}.
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept=".docx,.md,.markdown,.html,.htm,.txt,.text,.mydoc,.mero,.json"
        multiple
        hidden
        onChange={(event) => {
          if (event.target.files) void handleImportFiles(event.target.files);
        }}
      />

      <LinkDialog open={linkOpen} onOpenChange={setLinkOpen} editor={editor} />
      <ImageDialog open={imageOpen} onOpenChange={setImageOpen} editor={editor} />
      <ChartDialog
        open={chartOpen}
        onOpenChange={(open) => {
          setChartOpen(open);
          if (!open) setChartEdit(null);
        }}
        editor={editor}
        editPosition={chartEdit?.position ?? null}
        initialSpec={chartEdit?.spec ?? null}
      />
      <DrawingDialog
        open={drawingOpen}
        onOpenChange={(open) => {
          setDrawingOpen(open);
          if (!open) setDrawingEdit(null);
        }}
        editor={editor}
        editPosition={drawingEdit?.position ?? null}
        initialSrc={drawingEdit?.src ?? null}
      />
      <VoiceTypingDialog open={voiceOpen} onOpenChange={setVoiceOpen} editor={editor} />
      <TemplateGallery
        open={templatesOpen}
        onOpenChange={setTemplatesOpen}
        onUseTemplate={(template) => void handleUseTemplate(template)}
      />
      <ExportDialog
        open={exportOpen}
        onOpenChange={setExportOpen}
        editor={editor}
        title={title}
        pageSettings={pageSettings}
        sheetRef={sheetRef}
        onPrint={() => void handlePrint()}
      />
      <PageSetupDialog
        open={pageSetupOpen}
        onOpenChange={setPageSetupOpen}
        settings={pageSettings}
        onChange={handlePageSettingsChange}
      />
      <ShortcutsDialog open={shortcutsOpen} onOpenChange={setShortcutsOpen} />
      <StatisticsDialog
        open={statsOpen}
        onOpenChange={setStatsOpen}
        title={title}
        stats={stats}
        pageSettings={pageSettings}
        createdAt={activeDoc.createdAt}
        updatedAt={lastSavedAt || activeDoc.updatedAt}
      />
      <HtmlDialog
        open={htmlOpen}
        onOpenChange={setHtmlOpen}
        editor={editor}
        title={title}
        pageSettings={pageSettings}
      />
      <DictionaryDialog
        open={dictionaryOpen}
        onOpenChange={setDictionaryOpen}
        initialWord={dictionaryWord}
        personalWords={personalWords}
        onAddPersonalWord={handleAddPersonalWord}
        onRemovePersonalWord={handleRemovePersonalWord}
      />
      <PreferencesDialog
        open={preferencesOpen}
        onOpenChange={setPreferencesOpen}
        preferences={preferences}
        onChange={updatePreferences}
        onOpenShortcuts={() => {
          setPreferencesOpen(false);
          setShortcutsOpen(true);
        }}
      />
      <AboutDialog
        open={aboutOpen}
        onOpenChange={setAboutOpen}
        onOpenShortcuts={() => {
          setAboutOpen(false);
          setShortcutsOpen(true);
        }}
      />

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title={`Delete “${deleteTarget?.title ?? "document"}”?`}
        description="This removes the document from this browser. The action cannot be undone."
        confirmLabel="Delete document"
        onConfirm={handleConfirmDelete}
      />

      <SpellSuggestionPopover
        editor={editor}
        onAddPersonalWord={handleAddPersonalWord}
        onLookup={(word) => handleOpenDictionary(word)}
      />

      {focusMode ? (
        <div className="pointer-events-none fixed bottom-4 left-1/2 z-20 -translate-x-1/2">
          <span className="rounded-full border border-border bg-card/90 px-3 py-1 text-[10px] font-medium text-muted-foreground shadow-sm backdrop-blur">
            Focus mode · Esc to exit · {saveDescription}
          </span>
        </div>
      ) : null}
    </div>
  );
}
