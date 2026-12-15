import type { JSONContent } from "@tiptap/core";
import { createId } from "./utils";

export const DOC_FORMAT = "mero-document";
export const DOC_VERSION = 2;

export type PageSize = "A3" | "A4" | "A5" | "Letter" | "Legal";
export type PageOrientation = "portrait" | "landscape";

export interface PageSettings {
  size: PageSize;
  orientation: PageOrientation;
  /** Margin in millimetres. */
  marginMm: number;
  /** Page background colour as #rrggbb. */
  background: string;
}

export interface DocumentRecord {
  id: string;
  title: string;
  content: JSONContent;
  pageSettings: PageSettings;
  createdAt: number;
  updatedAt: number;
}

export interface DocumentMeta {
  id: string;
  title: string;
  excerpt: string;
  wordCount: number;
  charCount: number;
  createdAt: number;
  updatedAt: number;
}

export interface MeroDocumentFile {
  format: typeof DOC_FORMAT;
  version: number;
  title: string;
  content: JSONContent;
  pageSettings: PageSettings;
  exportedAt: string;
}

export const PAGE_SIZES: Record<PageSize, { label: string; widthMm: number; heightMm: number }> = {
  A4: { label: "A4", widthMm: 210, heightMm: 297 },
  Letter: { label: "Letter", widthMm: 215.9, heightMm: 279.4 },
  Legal: { label: "Legal", widthMm: 215.9, heightMm: 355.6 },
  A5: { label: "A5", widthMm: 148, heightMm: 210 },
  A3: { label: "A3", widthMm: 297, heightMm: 420 },
};

export const PAGE_SIZE_OPTIONS: PageSize[] = ["A4", "Letter", "Legal", "A5", "A3"];

export const DEFAULT_PAGE_SETTINGS: PageSettings = {
  size: "A4",
  orientation: "portrait",
  marginMm: 20,
  background: "#ffffff",
};

export const PAGE_BACKGROUND_PRESETS: Array<{ label: string; value: string }> = [
  { label: "White", value: "#ffffff" },
  { label: "Ivory", value: "#fffbf2" },
  { label: "Mist", value: "#f1f6ff" },
  { label: "Sage", value: "#f1f7f1" },
  { label: "Blush", value: "#fff5f6" },
  { label: "Slate", value: "#1e293b" },
];

export function emptyDocumentContent(): JSONContent {
  return { type: "doc", content: [{ type: "paragraph" }] };
}

export function createDocumentRecord(
  input: Partial<Pick<DocumentRecord, "title" | "content" | "pageSettings">> = {},
): DocumentRecord {
  const now = Date.now();
  return {
    id: createId("doc"),
    title: input.title?.trim() || "Untitled document",
    content: input.content ?? emptyDocumentContent(),
    pageSettings: normalizePageSettings(input.pageSettings),
    createdAt: now,
    updatedAt: now,
  };
}

export function normalizePageSettings(input: unknown): PageSettings {
  const candidate = (input ?? {}) as Partial<PageSettings>;
  const size =
    candidate.size && candidate.size in PAGE_SIZES
      ? (candidate.size as PageSize)
      : DEFAULT_PAGE_SETTINGS.size;
  const orientation: PageOrientation =
    candidate.orientation === "landscape" ? "landscape" : "portrait";
  const rawMargin = Number(candidate.marginMm);
  const marginMm = Number.isFinite(rawMargin)
    ? Math.min(60, Math.max(0, Math.round(rawMargin * 2) / 2))
    : DEFAULT_PAGE_SETTINGS.marginMm;
  const background = normalizeHexColor(candidate.background);
  return { size, orientation, marginMm, background };
}

export function normalizeHexColor(value: unknown): string {
  if (typeof value !== "string") return DEFAULT_PAGE_SETTINGS.background;
  const trimmed = value.trim();
  if (/^#[0-9a-f]{6}$/i.test(trimmed)) return trimmed.toLowerCase();
  if (/^#[0-9a-f]{3}$/i.test(trimmed)) {
    const [r, g, b] = trimmed.slice(1).split("");
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }
  return DEFAULT_PAGE_SETTINGS.background;
}

export function pageDimensions(settings: PageSettings): { widthMm: number; heightMm: number } {
  const size = PAGE_SIZES[settings.size] ?? PAGE_SIZES.A4;
  return settings.orientation === "landscape"
    ? { widthMm: size.heightMm, heightMm: size.widthMm }
    : { widthMm: size.widthMm, heightMm: size.heightMm };
}

export function pageSizeLabel(settings: PageSettings): string {
  return `${settings.size} · ${settings.orientation === "portrait" ? "Portrait" : "Landscape"}`;
}

export function pagePrintCss(settings: PageSettings): string {
  const { widthMm, heightMm } = pageDimensions(settings);
  return `@page { size: ${widthMm}mm ${heightMm}mm; margin: ${settings.marginMm}mm; }`;
}

interface Rgb {
  r: number;
  g: number;
  b: number;
}

export function hexToRgb(hex: string): Rgb {
  const normalized = normalizeHexColor(hex);
  const value = Number.parseInt(normalized.slice(1), 16);
  return { r: (value >> 16) & 255, g: (value >> 8) & 255, b: value & 255 };
}

/** Pick readable document colours for an arbitrary page background. */
export function documentColorsForBackground(background: string): {
  text: string;
  muted: string;
  border: string;
  accent: string;
  codeBackground: string;
  headerBackground: string;
  selectionBackground: string;
  placeholder: string;
} {
  const { r, g, b } = hexToRgb(background);
  // Relative luminance with sRGB gamma approximation.
  const channel = (value: number) => {
    const v = value / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  const luminance = 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
  if (luminance < 0.36) {
    return {
      text: "#f8fafc",
      muted: "#cbd5e1",
      border: "rgba(248, 250, 252, 0.24)",
      accent: "#93c5fd",
      codeBackground: "rgba(248, 250, 252, 0.14)",
      headerBackground: "rgba(248, 250, 252, 0.1)",
      selectionBackground: "rgba(147, 197, 253, 0.24)",
      placeholder: "rgba(203, 213, 225, 0.7)",
    };
  }
  return {
    text: "#1e293b",
    muted: "#64748b",
    border: "#e2e8f0",
    accent: "#2f6fed",
    codeBackground: "#eef2f7",
    headerBackground: "#f1f5f9",
    selectionBackground: "rgba(47, 111, 237, 0.12)",
    placeholder: "rgba(100, 116, 139, 0.7)",
  };
}

export function documentCssVariables(settings: PageSettings): Record<string, string> {
  const { widthMm, heightMm } = pageDimensions(settings);
  const colors = documentColorsForBackground(settings.background);
  return {
    "--page-width": `${widthMm}mm`,
    "--page-height": `${heightMm}mm`,
    "--page-padding": `${settings.marginMm}mm`,
    "--page-background": settings.background,
    "--doc-bg": settings.background,
    "--doc-text": colors.text,
    "--doc-muted": colors.muted,
    "--doc-border": colors.border,
    "--doc-accent": colors.accent,
    "--doc-code-bg": colors.codeBackground,
    "--doc-th-bg": colors.headerBackground,
    "--doc-selection-bg": colors.selectionBackground,
    "--doc-placeholder": colors.placeholder,
  };
}

const BLOCK_TYPES = new Set([
  "paragraph",
  "heading",
  "blockquote",
  "codeBlock",
  "listItem",
  "bulletList",
  "orderedList",
  "taskList",
  "taskItem",
  "table",
  "tableRow",
  "tableCell",
  "tableHeader",
  "horizontalRule",
]);

/** Extract plain text from TipTap JSON (used for counts, excerpts and search). */
export function jsonToPlainText(content: JSONContent | null | undefined): string {
  if (!content) return "";
  const parts: string[] = [];
  const walk = (node: JSONContent) => {
    if (!node) return;
    if (node.type === "text") {
      parts.push(node.text ?? "");
      return;
    }
    if (node.type === "hardBreak") {
      parts.push("\n");
      return;
    }
    if (node.type === "image" && typeof node.attrs?.alt === "string" && node.attrs.alt) {
      parts.push(node.attrs.alt);
    }
    if (Array.isArray(node.content)) {
      for (const child of node.content) walk(child);
    }
    if (node.type && BLOCK_TYPES.has(node.type)) parts.push("\n");
  };
  walk(content);
  return parts
    .join("")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).filter(Boolean).length;
}

export function countCharacters(text: string): number {
  return Array.from(text).length;
}

export function readingTimeMinutes(wordCount: number): number {
  return wordCount === 0 ? 0 : Math.max(1, Math.ceil(wordCount / 200));
}

export function excerptFromText(text: string, maxLength = 140): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= maxLength) return clean;
  return `${clean.slice(0, maxLength).trimEnd()}…`;
}

export function metaFromRecord(record: DocumentRecord): DocumentMeta {
  const text = jsonToPlainText(record.content);
  return {
    id: record.id,
    title: record.title || "Untitled document",
    excerpt: excerptFromText(text),
    wordCount: countWords(text),
    charCount: countCharacters(text),
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

export function isMeroDocumentFile(value: unknown): value is MeroDocumentFile {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<MeroDocumentFile>;
  return (
    candidate.format === DOC_FORMAT &&
    typeof candidate.content === "object" &&
    candidate.content !== null &&
    (candidate.content as JSONContent).type === "doc"
  );
}

export function isTiptapDocument(value: unknown): value is JSONContent {
  return Boolean(
    value &&
      typeof value === "object" &&
      (value as JSONContent).type === "doc" &&
      ((value as JSONContent).content === undefined ||
        Array.isArray((value as JSONContent).content)),
  );
}
