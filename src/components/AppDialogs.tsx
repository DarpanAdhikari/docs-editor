import {
  Check,
  Database,
  HardDrive,
  Info,
  Keyboard,
  Monitor,
  Moon,
  Settings2,
  ShieldCheck,
  Sparkles,
  Sun,
  Zap,
} from "lucide-react";
import { useEffect, useState } from "react";
import type { Preferences } from "@/hooks/usePreferences";
import { type ThemeMode, useTheme } from "@/hooks/useTheme";
import { getStorageEstimate } from "@/lib/storage";
import { assetUrl, cn, formatBytes } from "@/lib/utils";
import { Button } from "./ui/button";
import { Modal } from "./ui/dialog";

const THEMES: Array<{ value: ThemeMode; label: string; icon: typeof Sun }> = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
];

const SAVE_DELAYS = [
  { value: 500, label: "Fast", hint: "0.5 s after typing stops" },
  { value: 800, label: "Balanced", hint: "0.8 s - recommended" },
  { value: 1500, label: "Relaxed", hint: "1.5 s" },
  { value: 3000, label: "Battery saver", hint: "3 s" },
];

function Toggle({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description: string;
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-1">
      <div className="min-w-0">
        <div className="text-sm font-medium text-foreground">{label}</div>
        <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={cn(
          "mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full border border-transparent p-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60",
          checked ? "bg-primary" : "bg-muted-foreground/30",
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            "h-5 w-5 rounded-full bg-white shadow-sm transition-transform",
            checked ? "translate-x-5" : "translate-x-0",
          )}
        />
      </button>
    </div>
  );
}

export interface PreferencesDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  preferences: Preferences;
  onChange: (patch: Partial<Preferences>) => void;
  onOpenShortcuts: () => void;
}

export function PreferencesDialog({
  open,
  onOpenChange,
  preferences,
  onChange,
  onOpenShortcuts,
}: PreferencesDialogProps) {
  const { theme, setTheme } = useTheme();
  const [storage, setStorage] = useState<{ usage?: number; quota?: number }>({});

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    void getStorageEstimate().then((estimate) => {
      if (!cancelled) setStorage(estimate);
    });
    return () => {
      cancelled = true;
    };
  }, [open]);

  const percent =
    storage.usage !== undefined && storage.quota
      ? Math.min(100, Math.max(0, (storage.usage / storage.quota) * 100))
      : null;

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={
        <span className="inline-flex items-center gap-2">
          <Settings2 className="h-4 w-4 text-primary" />
          Preferences
        </span>
      }
      description="Tune the editor to match the way you write. Settings are remembered on this device."
      size="md"
    >
      <section>
        <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Appearance
        </h3>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {THEMES.map((option) => {
            const Icon = option.icon;
            const active = theme === option.value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => setTheme(option.value)}
                aria-pressed={active}
                className={cn(
                  "flex flex-col items-center gap-1.5 rounded-xl border p-3 text-xs font-medium transition-colors",
                  active
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border bg-card text-muted-foreground hover:bg-accent hover:text-foreground",
                )}
              >
                <Icon className="h-4 w-4" />
                {option.label}
                {active ? <Check className="h-3 w-3" /> : null}
              </button>
            );
          })}
        </div>
      </section>

      <section className="mt-5 border-t border-border pt-4">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Writing &amp; saving
        </h3>
        <div className="mt-2 space-y-3">
          <Toggle
            checked={preferences.spellcheckEnabled}
            onChange={(checked) => onChange({ spellcheckEnabled: checked })}
            label="Nepali spell check"
            description="Underline Devanagari words that are not in the local dictionary. Works fully offline."
          />

          <div>
            <div className="flex items-center gap-1.5 text-sm font-medium text-foreground">
              <Zap className="h-3.5 w-3.5 text-muted-foreground" />
              Autosave
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Changes are written to this browser’s local database automatically.
            </p>
            <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
              {SAVE_DELAYS.map((option) => {
                const active = preferences.autoSaveDelay === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => onChange({ autoSaveDelay: option.value })}
                    aria-pressed={active}
                    className={cn(
                      "flex items-center justify-between rounded-lg border px-3 py-2 text-left text-xs transition-colors",
                      active
                        ? "border-primary bg-primary/5 text-foreground"
                        : "border-border bg-card text-muted-foreground hover:bg-accent",
                    )}
                  >
                    <span className="font-medium">{option.label}</span>
                    <span className="text-[11px] text-muted-foreground">{option.hint}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <section className="mt-5 border-t border-border pt-4">
        <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          <HardDrive className="h-3.5 w-3.5" />
          Local storage
        </h3>
        <div className="mt-2 rounded-xl border border-border bg-muted/30 p-3">
          {percent === null ? (
            <p className="text-xs text-muted-foreground">
              Storage usage is not available in this browser.
            </p>
          ) : (
            <>
              <div className="h-1.5 overflow-hidden rounded-full bg-foreground/10">
                <div
                  className="h-full rounded-full bg-primary transition-[width]"
                  style={{ width: `${Math.max(1.5, percent)}%` }}
                />
              </div>
              <div className="mt-2 flex items-center justify-between text-[11px] text-muted-foreground">
                <span>
                  {formatBytes(storage.usage ?? 0)} used of {formatBytes(storage.quota ?? 0)}
                </span>
                <span>{percent.toFixed(percent < 1 ? 1 : 0)}%</span>
              </div>
            </>
          )}
          <p className="mt-2 flex items-start gap-1.5 text-[11px] leading-relaxed text-muted-foreground">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            Documents, images and personal words stay in this browser. Nothing is uploaded.
          </p>
        </div>
      </section>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
        <Button type="button" variant="ghost" size="sm" onClick={onOpenShortcuts}>
          <Keyboard className="h-4 w-4" /> Keyboard shortcuts
        </Button>
        <Button type="button" onClick={() => onOpenChange(false)}>
          Done
        </Button>
      </div>
    </Modal>
  );
}

export interface AboutDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onOpenShortcuts: () => void;
}

const FEATURES = [
  { icon: Sparkles, label: "Rich formatting & templates" },
  { icon: Database, label: "Offline document library" },
  { icon: ShieldCheck, label: "Private by design" },
  { icon: Keyboard, label: "Full keyboard support" },
];

export function AboutDialog({ open, onOpenChange, onOpenShortcuts }: AboutDialogProps) {
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={
        <span className="inline-flex items-center gap-2">
          <Info className="h-4 w-4 text-primary" />
          About Mero Document
        </span>
      }
      description="A modern, free document editor built for everyone - with first-class Nepali support."
      size="md"
    >
      <div className="flex items-start gap-4">
        <img
          src={assetUrl("logo-mark.png")}
          alt="Mero Document logo"
          width={56}
          height={56}
          className="h-14 w-14 rounded-2xl object-contain shadow-md"
        />
        <div className="min-w-0">
          <h3 className="text-lg font-semibold tracking-tight text-foreground">Mero Document</h3>
          <p className="text-xs text-muted-foreground">Version 2.0 · Local-first web edition</p>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Write, format, illustrate and export documents right in your browser. Your work is
            stored on this device, so the editor keeps working when the network does not.
          </p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2">
        {FEATURES.map((feature) => {
          const Icon = feature.icon;
          return (
            <div
              key={feature.label}
              className="flex items-center gap-2 rounded-lg border border-border bg-muted/30 px-2.5 py-2 text-xs text-foreground"
            >
              <Icon className="h-3.5 w-3.5 shrink-0 text-primary" />
              <span className="min-w-0">{feature.label}</span>
            </div>
          );
        })}
      </div>

      <div className="mt-4 rounded-xl border border-border bg-card p-3 text-xs leading-relaxed text-muted-foreground">
        <p>
          <span className="font-medium text-foreground">Credits:</span> Built with React, Vite,
          TipTap and Tailwind CSS. Nepali dictionary data and the original Mero Document concept by
          Darpan Adhikari. Fonts are self-hosted and licensed under the SIL Open Font License.
        </p>
        <p className="mt-2">
          <span className="font-medium text-foreground">Privacy:</span> No accounts, analytics or
          document uploads. Exports are generated locally in your browser.
        </p>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
        <Button type="button" variant="ghost" size="sm" onClick={onOpenShortcuts}>
          <Keyboard className="h-4 w-4" /> Shortcuts
        </Button>
        <Button type="button" onClick={() => onOpenChange(false)}>
          Start writing
        </Button>
      </div>
    </Modal>
  );
}
