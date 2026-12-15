import type { Editor } from "@tiptap/core";
import { ChartColumn, ChartLine, ChartPie, Loader2, Plus, Trash2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  insertImages,
  type SavedSelection,
  saveSelection,
  updateImageNodeAt,
} from "@/editor/commands";
import {
  CHART_PALETTES,
  type ChartPalette,
  type ChartSpec,
  type ChartType,
  chartToDataUrl,
  DEFAULT_CHART_SPEC,
  normalizeChartSpec,
} from "@/lib/charts";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";
import { Modal, ModalFooter } from "./ui/dialog";

const TYPES: Array<{ value: ChartType; label: string; icon: typeof ChartColumn }> = [
  { value: "bar", label: "Bar", icon: ChartColumn },
  { value: "line", label: "Line", icon: ChartLine },
  { value: "pie", label: "Pie", icon: ChartPie },
];

interface ChartRow {
  label: string;
  value: string;
}

export function ChartDialog({
  open,
  onOpenChange,
  editor,
  editPosition = null,
  initialSpec = null,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editor: Editor;
  editPosition?: number | null;
  initialSpec?: ChartSpec | null;
}) {
  const editing = editPosition !== null;
  const [type, setType] = useState<ChartType>("bar");
  const [title, setTitle] = useState("");
  const [rows, setRows] = useState<ChartRow[]>([]);
  const [palette, setPalette] = useState<ChartPalette>("ocean");
  const [width, setWidth] = useState("720");
  const [height, setHeight] = useState("420");
  const [busy, setBusy] = useState(false);
  const selectionRef = useRef<SavedSelection | null>(null);

  useEffect(() => {
    if (!open) return;
    const source = initialSpec ? normalizeChartSpec(initialSpec) : DEFAULT_CHART_SPEC;
    setType(source.type);
    setTitle(source.title);
    setRows(
      source.labels.map((label, index) => ({ label, value: String(source.values[index] ?? 0) })),
    );
    setPalette(source.palette);
    setWidth(String(source.width));
    setHeight(String(source.height));
    setBusy(false);
    selectionRef.current = saveSelection(editor);
  }, [open, initialSpec, editor]);

  const { spec, errors } = useMemo(() => {
    const problems: string[] = [];
    if (rows.length === 0) problems.push("Add at least one data row.");
    if (rows.some((row) => row.label.trim() === "")) problems.push("Every row needs a label.");
    const numbers = rows.map((row) => (row.value.trim() === "" ? Number.NaN : Number(row.value)));
    if (numbers.some((value) => !Number.isFinite(value))) {
      problems.push("Every value must be a number.");
    }
    if (type === "pie") {
      if (numbers.some((value) => Number.isFinite(value) && value < 0)) {
        problems.push("Pie charts need non-negative values.");
      }
      if (numbers.every((value) => !Number.isFinite(value) || value === 0)) {
        problems.push("Add at least one value greater than zero.");
      }
    }
    const numericWidth = Number(width);
    const numericHeight = Number(height);
    if (!Number.isFinite(numericWidth) || numericWidth < 320 || numericWidth > 1600) {
      problems.push("Width must be between 320 and 1600 pixels.");
    }
    if (!Number.isFinite(numericHeight) || numericHeight < 220 || numericHeight > 1200) {
      problems.push("Height must be between 220 and 1200 pixels.");
    }
    if (problems.length > 0) return { spec: null as ChartSpec | null, errors: problems };
    const result = normalizeChartSpec({
      type,
      title: title.trim(),
      labels: rows.map((row) => row.label.trim()),
      values: numbers,
      width: numericWidth,
      height: numericHeight,
      palette,
    });
    return { spec: result, errors: [] };
  }, [rows, type, title, width, height, palette]);

  const previewUrl = spec ? chartToDataUrl(spec) : null;

  const updateRow = (index: number, patch: Partial<ChartRow>) => {
    setRows((current) =>
      current.map((row, rowIndex) => (rowIndex === index ? { ...row, ...patch } : row)),
    );
  };

  const handleSubmit = () => {
    if (!spec) return;
    const attrs = {
      src: chartToDataUrl(spec),
      alt: spec.title || "Chart",
      title: spec.title || null,
      width: spec.width,
      height: spec.height,
      chart: JSON.stringify(spec),
      drawing: false,
    };
    setBusy(true);
    try {
      if (editing && editPosition !== null) {
        const updated = updateImageNodeAt(editor, editPosition, attrs);
        if (!updated) throw new Error("The chart could not be found. Try selecting it again.");
        editor.commands.focus();
      } else {
        insertImages(editor, [{ ...attrs, align: "center" }], selectionRef.current ?? undefined);
      }
      toast.success(editing ? "Chart updated" : "Chart inserted");
      onOpenChange(false);
    } catch (error) {
      toast.error("Could not save the chart", {
        description: error instanceof Error ? error.message : undefined,
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={editing ? "Edit chart" : "Insert chart"}
      description="Charts are saved as high-quality images and stay crisp in every export."
      size="xl"
    >
      <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
        <div className="min-w-0 space-y-4">
          <div>
            <span className="mb-1.5 block text-sm font-medium">Chart type</span>
            <div className="grid grid-cols-3 gap-2">
              {TYPES.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setType(item.value)}
                    aria-pressed={type === item.value}
                    className={cn(
                      "flex h-10 items-center justify-center gap-1.5 rounded-lg border text-sm font-medium transition-colors",
                      type === item.value
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border bg-card text-muted-foreground hover:bg-accent",
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="chart-title-input" className="text-sm font-medium">
              Title <span className="font-normal text-muted-foreground">(optional)</span>
            </label>
            <input
              id="chart-title-input"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="e.g. Quarterly revenue"
              className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25"
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-sm font-medium">Data</span>
              <span className="text-xs text-muted-foreground">{rows.length} of 16 rows</span>
            </div>
            <div className="space-y-2">
              <div className="grid grid-cols-[1fr_100px_32px] gap-2 px-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                <span>Label</span>
                <span>Value</span>
                <span />
              </div>
              <div className="thin-scrollbar max-h-64 space-y-2 overflow-y-auto pr-1">
                {rows.map((row, index) => (
                  <div key={index} className="grid grid-cols-[1fr_100px_32px] items-center gap-2">
                    <input
                      value={row.label}
                      onChange={(event) => updateRow(index, { label: event.target.value })}
                      aria-label={`Row ${index + 1} label`}
                      placeholder={`Item ${index + 1}`}
                      className="h-9 w-full min-w-0 rounded-lg border border-input bg-background px-2.5 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25"
                    />
                    <input
                      value={row.value}
                      onChange={(event) => updateRow(index, { value: event.target.value })}
                      aria-label={`Row ${index + 1} value`}
                      inputMode="decimal"
                      type="number"
                      step="any"
                      className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setRows((current) => current.filter((_, rowIndex) => rowIndex !== index))
                      }
                      disabled={rows.length <= 1}
                      aria-label={`Remove row ${index + 1}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive disabled:pointer-events-none disabled:opacity-30"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setRows((current) => [
                    ...current,
                    { label: `Item ${current.length + 1}`, value: "0" },
                  ])
                }
                disabled={rows.length >= 16}
              >
                <Plus className="h-3.5 w-3.5" /> Add row
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <label className="space-y-1.5 text-xs font-medium text-muted-foreground">
              Palette
              <select
                value={palette}
                onChange={(event) => setPalette(event.target.value as ChartPalette)}
                className="block h-9 w-full rounded-lg border border-input bg-background px-2 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25"
              >
                {Object.keys(CHART_PALETTES).map((name) => (
                  <option key={name} value={name}>
                    {name[0].toUpperCase() + name.slice(1)}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1.5 text-xs font-medium text-muted-foreground">
              Width (px)
              <input
                type="number"
                min={320}
                max={1600}
                step={10}
                value={width}
                onChange={(event) => setWidth(event.target.value)}
                className="block h-9 w-full rounded-lg border border-input bg-background px-2 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25"
              />
            </label>
            <label className="space-y-1.5 text-xs font-medium text-muted-foreground">
              Height (px)
              <input
                type="number"
                min={220}
                max={1200}
                step={10}
                value={height}
                onChange={(event) => setHeight(event.target.value)}
                className="block h-9 w-full rounded-lg border border-input bg-background px-2 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25"
              />
            </label>
          </div>
        </div>

        <div className="flex min-w-0 flex-col">
          <div className="mb-2 text-sm font-medium">Preview</div>
          <div className="flex min-h-[260px] flex-1 items-center justify-center overflow-hidden rounded-xl border border-border bg-muted/50 p-3">
            {previewUrl ? (
              <img
                src={previewUrl}
                alt="Chart preview"
                className="max-h-[360px] w-auto max-w-full rounded-lg shadow-sm"
              />
            ) : (
              <p className="max-w-xs text-center text-xs leading-relaxed text-muted-foreground">
                Fix the highlighted details to see a live preview.
              </p>
            )}
          </div>
          {errors.length > 0 ? (
            <ul className="mt-3 space-y-1 text-xs text-destructive" role="alert">
              {errors.map((message) => (
                <li key={message}>• {message}</li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>

      <ModalFooter>
        <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>
          Cancel
        </Button>
        <Button type="button" onClick={handleSubmit} disabled={busy || !spec}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {editing ? "Update chart" : "Insert chart"}
        </Button>
      </ModalFooter>
    </Modal>
  );
}
