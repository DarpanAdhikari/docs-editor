export interface FontOption {
  label: string;
  /** CSS font-family stack stored in the document. Empty means editor default. */
  value: string;
  /** First family name, used to match imported documents. */
  family: string;
}

export const FONT_OPTIONS: FontOption[] = [
  {
    label: "Inter",
    family: "Inter",
    value: '"Inter", "Noto Sans Devanagari", ui-sans-serif, system-ui, sans-serif',
  },
  {
    label: "Lora",
    family: "Lora",
    value: '"Lora", "Noto Serif Devanagari", Georgia, serif',
  },
  {
    label: "Noto Serif Devanagari",
    family: "Noto Serif Devanagari",
    value: '"Noto Serif Devanagari", "Lora", Georgia, serif',
  },
  {
    label: "Playfair Display",
    family: "Playfair Display",
    value: '"Playfair Display", Georgia, serif',
  },
  {
    label: "Noto Sans Devanagari",
    family: "Noto Sans Devanagari",
    value: '"Noto Sans Devanagari", "Inter", sans-serif',
  },
  {
    label: "Oswald",
    family: "Oswald",
    value: '"Oswald", "Noto Sans Devanagari", sans-serif',
  },
  {
    label: "Roboto Mono",
    family: "Roboto Mono",
    value: '"Roboto Mono", "Noto Sans Devanagari", monospace',
  },
  {
    label: "Caveat",
    family: "Caveat",
    value: '"Caveat", cursive',
  },
  {
    label: "Georgia",
    family: "Georgia",
    value: 'Georgia, "Noto Serif Devanagari", serif',
  },
  {
    label: "Times New Roman",
    family: "Times New Roman",
    value: '"Times New Roman", "Noto Serif Devanagari", serif',
  },
  {
    label: "Arial",
    family: "Arial",
    value: 'Arial, "Noto Sans Devanagari", sans-serif',
  },
  {
    label: "Courier New",
    family: "Courier New",
    value: '"Courier New", "Noto Sans Devanagari", monospace',
  },
];

export const FONT_SIZE_OPTIONS = [
  8, 9, 10, 11, 12, 13, 14, 16, 18, 20, 22, 24, 28, 32, 36, 48, 60, 72,
];

export const LINE_HEIGHT_OPTIONS = [
  { label: "1.0", value: "1" },
  { label: "1.15", value: "1.15" },
  { label: "1.5", value: "1.5" },
  { label: "2.0", value: "2" },
  { label: "2.5", value: "2.5" },
];

/** Match a stored CSS font-family value to a picker option (first family wins). */
export function matchFontOption(fontFamily: string | null | undefined): FontOption | undefined {
  if (!fontFamily) return undefined;
  const first = fontFamily
    .split(",")[0]
    ?.trim()
    .replace(/^['"]|['"]$/g, "")
    .toLowerCase();
  return FONT_OPTIONS.find(
    (option) =>
      option.family.toLowerCase() === first ||
      option.value.toLowerCase() === fontFamily.toLowerCase(),
  );
}

export function fontSizeValue(size: string | null | undefined): string {
  if (!size) return "";
  const numeric = Number.parseFloat(size);
  return Number.isFinite(numeric) ? String(numeric) : "";
}

export function parseBlockType(activeHeadingLevel: number | null): string {
  return activeHeadingLevel ? `h${activeHeadingLevel}` : "paragraph";
}

export const TEXT_COLOR_SWATCHES = [
  "#1e293b",
  "#475569",
  "#64748b",
  "#dc2626",
  "#ea580c",
  "#ca8a04",
  "#16a34a",
  "#0d9488",
  "#2563eb",
  "#4f46e5",
  "#7c3aed",
  "#db2777",
];

export const HIGHLIGHT_SWATCHES = [
  "#fef08a",
  "#fde68a",
  "#fed7aa",
  "#fecaca",
  "#fbcfe8",
  "#e9d5ff",
  "#c7d2fe",
  "#bfdbfe",
  "#a5f3fc",
  "#bbf7d0",
  "#d9f99d",
  "#e2e8f0",
];
