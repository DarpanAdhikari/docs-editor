import type { Editor } from "@tiptap/core";
import {
  BarChart3,
  BookOpen,
  Check,
  Clock3,
  Copy,
  Download,
  FileCode,
  Hash,
  Image as ImageIcon,
  Link2,
  ListTree,
  Loader2,
  Table2,
  Type,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import type { DocumentStats } from "@/editor/stats";
import { type PageSettings, pageDimensions, pageSizeLabel } from "@/lib/document";
import { copyTextToClipboard, downloadText } from "@/lib/download";
import { buildStandaloneHtml } from "@/lib/export";
import { formatDateTime, formatRelativeTime, sanitizeFileName } from "@/lib/utils";
import { Button } from "./ui/button";
import { Modal } from "./ui/dialog";

function StatCard({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: typeof Type;
  label: string;
  value: string | number;
  hint?: string;
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-3.5">
      <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
        <Icon className="h-3.5 w-3.5" />
        {label}
      </div>
      <div className="mt-1.5 text-2xl font-semibold tabular-nums tracking-tight text-foreground">
        {value}
      </div>
      {hint ? <div className="mt-0.5 text-[11px] text-muted-foreground">{hint}</div> : null}
    </div>
  );
}

export interface StatisticsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  stats: DocumentStats;
  pageSettings: PageSettings;
  createdAt: number;
  updatedAt: number;
}

export function StatisticsDialog({
  open,
  onOpenChange,
  title,
  stats,
  pageSettings,
  createdAt,
  updatedAt,
}: StatisticsDialogProps) {
  const dimensions = pageDimensions(pageSettings);
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={
        <span className="inline-flex items-center gap-2">
          <BarChart3 className="h-4 w-4 text-primary" />
          Document statistics
        </span>
      }
      description={title || "Untitled document"}
      size="md"
    >
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        <StatCard
          icon={Type}
          label="Words"
          value={stats.words.toLocaleString()}
          hint={`${stats.characters.toLocaleString()} characters`}
        />
        <StatCard
          icon={Clock3}
          label="Reading time"
          value={stats.readingMinutes === 0 ? "-" : `${stats.readingMinutes} min`}
          hint="About 200 words / min"
        />
        <StatCard
          icon={Hash}
          label="Paragraphs"
          value={stats.paragraphs.toLocaleString()}
          hint={`${stats.headings} ${stats.headings === 1 ? "heading" : "headings"}`}
        />
        <StatCard icon={ListTree} label="Headings" value={stats.headings} />
        <StatCard icon={Table2} label="Tables" value={stats.tables} />
        <StatCard icon={ImageIcon} label="Images" value={stats.images} />
        <StatCard icon={Link2} label="Links" value={stats.links} />
      </div>

      <div className="mt-4 rounded-xl border border-border bg-muted/40 p-3.5">
        <div className="flex items-center gap-2 text-sm font-medium text-foreground">
          <BookOpen className="h-4 w-4 text-muted-foreground" />
          Page
        </div>
        <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
          <dt className="text-muted-foreground">Format</dt>
          <dd className="text-right font-medium text-foreground">{pageSizeLabel(pageSettings)}</dd>
          <dt className="text-muted-foreground">Dimensions</dt>
          <dd className="text-right font-medium tabular-nums text-foreground">
            {Math.round(dimensions.widthMm * 10) / 10} × {Math.round(dimensions.heightMm * 10) / 10}{" "}
            mm
          </dd>
          <dt className="text-muted-foreground">Margin</dt>
          <dd className="text-right font-medium tabular-nums text-foreground">
            {pageSettings.marginMm} mm
          </dd>
        </dl>
      </div>

      <div className="mt-4 space-y-1 border-t border-border pt-3 text-[11px] text-muted-foreground">
        <p>Created {formatDateTime(createdAt)}</p>
        <p>Last saved {formatRelativeTime(updatedAt)}</p>
      </div>
    </Modal>
  );
}

export interface HtmlDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editor: Editor;
  title: string;
  pageSettings: PageSettings;
}

export function HtmlDialog({ open, onOpenChange, editor, title, pageSettings }: HtmlDialogProps) {
  const [html, setHtml] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) {
      setCopied(false);
      return;
    }
    setHtml(editor.getHTML());
  }, [open, editor]);

  const copy = async () => {
    try {
      await copyTextToClipboard(html);
      setCopied(true);
      toast.success("HTML copied to clipboard");
      window.setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      toast.error("Could not copy the HTML", {
        description: error instanceof Error ? error.message : undefined,
      });
    }
  };

  const download = () => {
    const page = buildStandaloneHtml({
      title: title || "Document",
      contentHtml: html,
      pageSettings,
    });
    downloadText(`${sanitizeFileName(title || "document")}.html`, page, "text/html");
    toast.success("HTML page downloaded");
  };

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={
        <span className="inline-flex items-center gap-2">
          <FileCode className="h-4 w-4 text-primary" />
          Document HTML
        </span>
      }
      description="A live snapshot of the editor content, useful for embedding or debugging."
      size="lg"
    >
      <textarea
        readOnly
        value={html}
        spellCheck={false}
        aria-label="Document HTML"
        className="thin-scrollbar min-h-[320px] w-full resize-none rounded-xl border border-border bg-muted/30 p-3 font-mono text-xs leading-relaxed text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
      />
      <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
        <Button type="button" variant="outline" onClick={() => void copy()}>
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          {copied ? "Copied" : "Copy HTML"}
        </Button>
        <Button type="button" onClick={download}>
          <Download className="h-4 w-4" /> Download page
        </Button>
      </div>
    </Modal>
  );
}

export function LoadingDialogBody() {
  return (
    <div className="flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground">
      <Loader2 className="h-4 w-4 animate-spin" /> Loading…
    </div>
  );
}
