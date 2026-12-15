import type { Editor } from "@tiptap/core";
import {
  FileCode,
  FileJson,
  FileText,
  FileType,
  ImageIcon,
  Loader2,
  Lock,
  Printer,
} from "lucide-react";
import type { RefObject } from "react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { DOC_FORMAT, DOC_VERSION, normalizePageSettings, type PageSettings } from "@/lib/document";
import { downloadBlob, downloadText } from "@/lib/download";
import { buildStandaloneHtml, buildWordDocument, renderElementAsPng } from "@/lib/export";
import { sanitizeFileName } from "@/lib/utils";
import { Modal } from "./ui/dialog";

type ExportFormat = "pdf" | "word" | "html" | "markdown" | "text" | "json" | "image";

interface FormatOption {
  id: ExportFormat;
  title: string;
  description: string;
  icon: typeof FileText;
  tint: string;
}

const FORMATS: FormatOption[] = [
  {
    id: "pdf",
    title: "PDF",
    description: "Print-ready. Opens your browser’s print dialog — choose Save as PDF.",
    icon: Printer,
    tint: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
  },
  {
    id: "word",
    title: "Word document",
    description: "A .doc file that opens in Microsoft Word, Pages and Google Docs.",
    icon: FileType,
    tint: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
  },
  {
    id: "html",
    title: "Web page (HTML)",
    description: "A complete standalone page with the document styling embedded.",
    icon: FileCode,
    tint: "bg-violet-500/10 text-violet-600 dark:text-violet-400",
  },
  {
    id: "markdown",
    title: "Markdown",
    description: "Clean .md output for notes, README files and static sites.",
    icon: FileText,
    tint: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  },
  {
    id: "text",
    title: "Plain text",
    description: "Just the words, without formatting or images.",
    icon: FileText,
    tint: "bg-slate-500/10 text-slate-600 dark:text-slate-400",
  },
  {
    id: "image",
    title: "Image (PNG)",
    description: "A high-resolution image of the page, useful for sharing.",
    icon: ImageIcon,
    tint: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  },
  {
    id: "json",
    title: "Mero backup",
    description: "A .mero file with the content, images and page settings. Re-import anytime.",
    icon: FileJson,
    tint: "bg-teal-500/10 text-teal-600 dark:text-teal-400",
  },
];

export function ExportDialog({
  open,
  onOpenChange,
  editor,
  title,
  pageSettings,
  sheetRef,
  onPrint,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editor: Editor;
  title: string;
  pageSettings: PageSettings;
  sheetRef: RefObject<HTMLDivElement | null>;
  onPrint: () => void;
}) {
  const [busy, setBusy] = useState<ExportFormat | null>(null);
  const baseName = sanitizeFileName(title || "Untitled document");
  const safePageSettings = normalizePageSettings(pageSettings);

  useEffect(() => {
    if (!open) setBusy(null);
  }, [open]);

  const exportFormat = async (format: ExportFormat) => {
    setBusy(format);
    try {
      switch (format) {
        case "pdf": {
          onOpenChange(false);
          window.setTimeout(onPrint, 80);
          break;
        }
        case "word": {
          const html = buildWordDocument({
            title: title || "Document",
            contentHtml: editor.getHTML(),
            pageSettings: safePageSettings,
          });
          downloadText(`${baseName}.doc`, html, "application/msword");
          toast.success("Word document downloaded");
          onOpenChange(false);
          break;
        }
        case "html": {
          const html = buildStandaloneHtml({
            title: title || "Document",
            contentHtml: editor.getHTML(),
            pageSettings: safePageSettings,
          });
          downloadText(`${baseName}.html`, html, "text/html");
          toast.success("HTML page downloaded");
          onOpenChange(false);
          break;
        }
        case "markdown": {
          downloadText(`${baseName}.md`, editor.getMarkdown(), "text/markdown");
          toast.success("Markdown downloaded");
          onOpenChange(false);
          break;
        }
        case "text": {
          downloadText(`${baseName}.txt`, editor.getText({ blockSeparator: "\n\n" }), "text/plain");
          toast.success("Plain text downloaded");
          onOpenChange(false);
          break;
        }
        case "json": {
          downloadText(
            `${baseName}.mero`,
            JSON.stringify(
              {
                format: DOC_FORMAT,
                version: DOC_VERSION,
                title: title || "Untitled document",
                content: editor.getJSON(),
                pageSettings: safePageSettings,
                exportedAt: new Date().toISOString(),
              },
              null,
              2,
            ),
            "application/json",
          );
          toast.success("Backup downloaded");
          onOpenChange(false);
          break;
        }
        case "image": {
          const element = sheetRef.current;
          if (!element) throw new Error("The document is not ready yet.");
          element.classList.add("is-exporting");
          // Let the browser apply the export-only styles before capturing.
          await new Promise((resolve) => window.setTimeout(resolve, 50));
          try {
            const blob = await renderElementAsPng(element, {
              background: safePageSettings.background,
            });
            downloadBlob(`${baseName}.png`, blob);
            toast.success("Image downloaded");
            onOpenChange(false);
          } finally {
            element.classList.remove("is-exporting");
          }
          break;
        }
        default:
          break;
      }
    } catch (error) {
      console.error(error);
      toast.error("Export failed", {
        description: error instanceof Error ? error.message : "Please try again.",
      });
    } finally {
      setBusy(null);
    }
  };

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Export your document"
      description={`Choose a format for “${title || "Untitled document"}”.`}
      size="lg"
    >
      <div className="grid gap-3 sm:grid-cols-2">
        {FORMATS.map((format) => {
          const Icon = format.icon;
          const isBusy = busy === format.id;
          return (
            <button
              key={format.id}
              type="button"
              onClick={() => void exportFormat(format.id)}
              disabled={busy !== null}
              className="group flex items-start gap-3 rounded-xl border border-border bg-card p-3.5 text-left transition-all hover:border-primary/40 hover:bg-accent/50 disabled:pointer-events-none disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${format.tint}`}
              >
                {isBusy ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <Icon className="h-5 w-5" />
                )}
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-foreground">{format.title}</span>
                <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
                  {format.description}
                </span>
              </span>
            </button>
          );
        })}
      </div>
      <p className="mt-5 flex items-start gap-2 rounded-lg border border-border bg-muted/50 px-3 py-2.5 text-xs leading-relaxed text-muted-foreground">
        <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        Every export is generated locally in your browser. Your document never leaves this device.
      </p>
    </Modal>
  );
}
