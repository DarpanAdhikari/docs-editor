import { ArrowLeftRight, RotateCcw } from "lucide-react";
import {
  DEFAULT_PAGE_SETTINGS,
  PAGE_BACKGROUND_PRESETS,
  PAGE_SIZE_OPTIONS,
  PAGE_SIZES,
  type PageOrientation,
  type PageSettings,
  pageDimensions,
  pageSizeLabel,
} from "@/lib/document";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";
import { Modal, ModalFooter } from "./ui/dialog";

const MARGIN_PRESETS = [10, 15, 20, 25, 30];

export function PageSetupDialog({
  open,
  onOpenChange,
  settings,
  onChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  settings: PageSettings;
  onChange: (settings: PageSettings) => void;
}) {
  const dimensions = pageDimensions(settings);
  const update = (patch: Partial<PageSettings>) => onChange({ ...settings, ...patch });

  const setOrientation = (orientation: PageOrientation) => update({ orientation });

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Page setup"
      description="These settings control the paper preview and printed output."
      size="md"
    >
      <div className="grid gap-6 sm:grid-cols-[1fr_190px]">
        <div className="min-w-0 space-y-5">
          <div className="space-y-1.5">
            <label htmlFor="page-size-select" className="text-sm font-medium">
              Paper size
            </label>
            <select
              id="page-size-select"
              value={settings.size}
              onChange={(event) => update({ size: event.target.value as PageSettings["size"] })}
              className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25"
            >
              {PAGE_SIZE_OPTIONS.map((size) => (
                <option key={size} value={size}>
                  {PAGE_SIZES[size].label} - {PAGE_SIZES[size].widthMm} ×{" "}
                  {PAGE_SIZES[size].heightMm} mm
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <span className="text-sm font-medium">Orientation</span>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { value: "portrait", label: "Portrait" },
                  { value: "landscape", label: "Landscape" },
                ] as const
              ).map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setOrientation(option.value)}
                  aria-pressed={settings.orientation === option.value}
                  className={cn(
                    "flex h-10 items-center justify-center gap-2 rounded-lg border text-sm font-medium transition-colors",
                    settings.orientation === option.value
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border bg-background text-muted-foreground hover:bg-accent",
                  )}
                >
                  <span
                    className={cn(
                      "inline-block rounded-[3px] border-2 border-current",
                      option.value === "portrait" ? "h-4 w-3" : "h-3 w-4",
                    )}
                  />
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="page-margin-input" className="text-sm font-medium">
              Margin <span className="font-normal text-muted-foreground">(millimetres)</span>
            </label>
            <div className="flex items-center gap-2">
              <input
                id="page-margin-input"
                type="number"
                min={0}
                max={60}
                step={0.5}
                value={settings.marginMm}
                onChange={(event) => {
                  const value = Number(event.target.value);
                  if (Number.isFinite(value)) {
                    update({ marginMm: Math.min(60, Math.max(0, value)) });
                  }
                }}
                className="h-10 w-24 rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25"
              />
              <div className="flex flex-wrap gap-1.5">
                {MARGIN_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => update({ marginMm: preset })}
                    className={cn(
                      "rounded-md border px-2 py-1 text-xs transition-colors",
                      settings.marginMm === preset
                        ? "border-primary text-primary"
                        : "border-border text-muted-foreground hover:bg-accent",
                    )}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="text-sm font-medium">Page background</span>
            <div className="flex flex-wrap items-center gap-2">
              {PAGE_BACKGROUND_PRESETS.map((preset) => (
                <button
                  key={preset.value}
                  type="button"
                  onClick={() => update({ background: preset.value })}
                  title={preset.label}
                  aria-label={`${preset.label} background`}
                  aria-pressed={settings.background === preset.value}
                  className={cn(
                    "h-7 w-7 rounded-full border shadow-inner transition-transform hover:scale-110",
                    settings.background === preset.value
                      ? "ring-2 ring-primary ring-offset-2 ring-offset-card"
                      : "border-border",
                  )}
                  style={{ backgroundColor: preset.value }}
                />
              ))}
              <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
                Custom
                <input
                  type="color"
                  value={settings.background}
                  onChange={(event) => update({ background: event.target.value })}
                  aria-label="Custom page background colour"
                />
              </label>
            </div>
            <p className="text-xs text-muted-foreground">
              Text colours adjust automatically for contrast on dark backgrounds.
            </p>
          </div>
        </div>

        <div className="flex flex-col items-center justify-start gap-3 rounded-xl border border-border bg-muted/50 p-4">
          <div
            className="flex items-center justify-center rounded-md shadow-md"
            style={{
              width: settings.orientation === "portrait" ? 110 : 146,
              height: settings.orientation === "portrait" ? 156 : 110,
              background: settings.background,
              padding: Math.max(4, settings.marginMm * 0.65),
            }}
          >
            <div
              className="h-full w-full rounded-sm"
              style={{
                border: "1px dashed rgba(100,116,139,0.45)",
                backgroundColor: settings.background,
              }}
            />
          </div>
          <div className="text-center text-xs text-muted-foreground">
            <div className="font-medium text-foreground">{pageSizeLabel(settings)}</div>
            <div>
              {Math.round(dimensions.widthMm * 10) / 10} ×{" "}
              {Math.round(dimensions.heightMm * 10) / 10} mm
            </div>
          </div>
        </div>
      </div>
      <ModalFooter>
        <Button
          type="button"
          variant="ghost"
          className="sm:mr-auto"
          onClick={() => onChange({ ...DEFAULT_PAGE_SETTINGS })}
        >
          <RotateCcw className="h-4 w-4" /> Reset
        </Button>
        <Button type="button" onClick={() => onOpenChange(false)}>
          Done
        </Button>
      </ModalFooter>
    </Modal>
  );
}

export function OrientationIcon({ orientation }: { orientation: PageOrientation }) {
  return orientation === "portrait" ? (
    <span className="inline-block h-4 w-3 rounded-[2px] border border-current" />
  ) : (
    <ArrowLeftRight className="h-4 w-4" />
  );
}
