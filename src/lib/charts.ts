import { clamp } from "./utils";

export type ChartType = "bar" | "line" | "pie";
export type ChartPalette = "ocean" | "sunset" | "forest" | "berry" | "mono";

export interface ChartSpec {
  type: ChartType;
  title: string;
  labels: string[];
  values: number[];
  width: number;
  height: number;
  palette: ChartPalette;
}

export const CHART_PALETTES: Record<ChartPalette, string[]> = {
  ocean: ["#2f6fed", "#0ea5e9", "#14b8a6", "#6366f1", "#38bdf8", "#8b5cf6", "#0891b2", "#1d4ed8"],
  sunset: ["#f97316", "#ef4444", "#f59e0b", "#ec4899", "#fb7185", "#ea580c", "#dc2626", "#fb923c"],
  forest: ["#15803d", "#0d9488", "#4d7c0f", "#16a34a", "#65a30d", "#047857", "#22c55e", "#3f6212"],
  berry: ["#7c3aed", "#db2777", "#9333ea", "#e11d48", "#a855f7", "#be185d", "#6d28d9", "#f472b6"],
  mono: ["#334155", "#475569", "#64748b", "#94a3b8", "#1e293b", "#0f172a", "#cbd5e1", "#78716c"],
};

export const DEFAULT_CHART_SPEC: ChartSpec = {
  type: "bar",
  title: "",
  labels: ["Jan", "Feb", "Mar", "Apr"],
  values: [24, 38, 30, 46],
  width: 720,
  height: 420,
  palette: "ocean",
};

const CHART_WIDTH = 720;
const CHART_HEIGHT = 420;
const INK = "#0f172a";
const MUTED = "#64748b";
const GRID = "#e2e8f0";
const SURFACE = "#ffffff";
const FONT = "'Inter', 'Segoe UI', 'Noto Sans Devanagari', Arial, sans-serif";

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function safeWidth(width: number): number {
  return Math.round(clamp(Number.isFinite(width) ? width : CHART_WIDTH, 320, 1600));
}

function safeHeight(height: number): number {
  return Math.round(clamp(Number.isFinite(height) ? height : CHART_HEIGHT, 220, 1200));
}

function truncateLabel(label: string, maxLength: number): string {
  const chars = Array.from(label);
  if (chars.length <= maxLength) return label;
  return `${chars.slice(0, Math.max(1, maxLength - 1)).join("")}…`;
}

function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return "0";
  const abs = Math.abs(value);
  if (abs >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `${(value / 1_000).toFixed(1)}k`;
  return Number.isInteger(value) ? String(value) : value.toFixed(2).replace(/\.?0+$/, "");
}

function niceStep(span: number, targetTicks: number): number {
  if (span <= 0) return 1;
  const raw = span / targetTicks;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const normalized = raw / magnitude;
  let step: number;
  if (normalized <= 1) step = 1;
  else if (normalized <= 2) step = 2;
  else if (normalized <= 5) step = 5;
  else step = 10;
  return step * magnitude;
}

interface Scale {
  min: number;
  max: number;
  ticks: number[];
  y: (value: number) => number;
}

function buildScale(values: number[], plotTop: number, plotBottom: number): Scale {
  const finite = values.filter((value) => Number.isFinite(value));
  let min = Math.min(0, ...finite);
  let max = Math.max(0, ...finite);
  if (min === max) max = min + 1;
  const step = niceStep(max - min, 4);
  min = Math.floor(min / step) * step;
  max = Math.ceil(max / step) * step;
  const ticks: number[] = [];
  for (let value = min; value <= max + step / 2; value += step) {
    ticks.push(Math.round(value * 1e6) / 1e6);
  }
  const span = max - min || 1;
  return {
    min,
    max,
    ticks,
    y: (value: number) => plotTop + ((max - value) / span) * (plotBottom - plotTop),
  };
}

function titleBlock(spec: ChartSpec, width: number): string {
  if (!spec.title.trim()) return "";
  return `<text x="28" y="38" font-family="${FONT}" font-size="20" font-weight="700" fill="${INK}">${escapeXml(
    truncateLabel(spec.title, Math.max(12, Math.floor(width / 11))),
  )}</text>`;
}

function roundedRect(x: number, y: number, width: number, height: number, radius: number): string {
  const r = Math.max(0, Math.min(radius, Math.abs(width) / 2, Math.abs(height) / 2));
  const x2 = x + width;
  const y2 = y + height;
  return `M ${x + r} ${y} H ${x2 - r} Q ${x2} ${y} ${x2} ${y + r} V ${y2 - r} Q ${x2} ${y2} ${x2 - r} ${y2} H ${
    x + r
  } Q ${x} ${y2} ${x} ${y2 - r} V ${y + r} Q ${x} ${y} ${x + r} ${y} Z`;
}

function renderAxes(
  spec: ChartSpec,
  plot: { left: number; top: number; right: number; bottom: number },
  scale: Scale,
): string {
  const parts: string[] = [];
  for (const tick of scale.ticks) {
    const y = scale.y(tick);
    parts.push(
      `<line x1="${plot.left}" y1="${y}" x2="${plot.right}" y2="${y}" stroke="${GRID}" stroke-width="1" />`,
      `<text x="${plot.left - 10}" y="${y + 4}" text-anchor="end" font-family="${FONT}" font-size="11" fill="${MUTED}">${formatNumber(tick)}</text>`,
    );
  }
  const baseline = scale.y(0);
  parts.push(
    `<line x1="${plot.left}" y1="${baseline}" x2="${plot.right}" y2="${baseline}" stroke="#cbd5e1" stroke-width="1.5" />`,
  );

  const count = spec.labels.length;
  const band = (plot.right - plot.left) / Math.max(1, count);
  const maxLabelChars = count > 8 ? 4 : count > 5 ? 6 : 10;
  const fontSize = count > 8 ? 9 : 11;
  for (let index = 0; index < count; index += 1) {
    const x = plot.left + band * index + band / 2;
    const label = truncateLabel(spec.labels[index] ?? "", maxLabelChars);
    parts.push(
      `<text x="${x}" y="${plot.bottom + 22}" text-anchor="middle" font-family="${FONT}" font-size="${fontSize}" fill="${MUTED}">${escapeXml(label)}</text>`,
    );
  }
  return parts.join("");
}

function renderBarChart(spec: ChartSpec, width: number, height: number): string {
  const plot = {
    left: 60,
    top: spec.title.trim() ? 70 : 32,
    right: width - 28,
    bottom: height - 46,
  };
  const scale = buildScale(spec.values, plot.top, plot.bottom);
  const count = Math.max(1, spec.labels.length);
  const band = (plot.right - plot.left) / count;
  const barWidth = Math.min(64, band * 0.58);
  const colors = CHART_PALETTES[spec.palette] ?? CHART_PALETTES.ocean;
  const zeroY = scale.y(0);
  const bars: string[] = [];
  for (let index = 0; index < count; index += 1) {
    const value = Number.isFinite(spec.values[index]) ? spec.values[index] : 0;
    const x = plot.left + band * index + (band - barWidth) / 2;
    const y = Math.min(scale.y(value), zeroY);
    const barHeight = Math.max(1, Math.abs(scale.y(value) - zeroY));
    const color = colors[index % colors.length];
    bars.push(
      `<path d="${roundedRect(x, y, barWidth, barHeight, Math.min(6, barWidth / 4))}" fill="${color}" />`,
    );
    if (spec.values.length <= 10) {
      const valueY = value >= 0 ? y - 7 : y + barHeight + 14;
      bars.push(
        `<text x="${x + barWidth / 2}" y="${valueY}" text-anchor="middle" font-family="${FONT}" font-size="11" font-weight="600" fill="${INK}">${formatNumber(value)}</text>`,
      );
    }
  }
  return `${titleBlock(spec, width)}${renderAxes(spec, plot, scale)}${bars.join("")}`;
}

function renderLineChart(spec: ChartSpec, width: number, height: number): string {
  const plot = {
    left: 60,
    top: spec.title.trim() ? 70 : 32,
    right: width - 28,
    bottom: height - 46,
  };
  const scale = buildScale(spec.values, plot.top, plot.bottom);
  const count = Math.max(1, spec.labels.length);
  const band = (plot.right - plot.left) / Math.max(1, count);
  const xFor = (index: number) => plot.left + band * index + band / 2;
  const colors = CHART_PALETTES[spec.palette] ?? CHART_PALETTES.ocean;
  const color = colors[0];
  const points = spec.labels.map((_, index) => {
    const value = Number.isFinite(spec.values[index]) ? spec.values[index] : 0;
    return { x: xFor(index), y: scale.y(value), value };
  });
  const linePath = points
    .map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`)
    .join(" ");
  const areaPath = `${linePath} L ${points[points.length - 1]?.x ?? plot.left} ${scale.y(0)} L ${
    points[0]?.x ?? plot.left
  } ${scale.y(0)} Z`;
  const dots = points
    .map(
      (point) =>
        `<circle cx="${point.x}" cy="${point.y}" r="4.5" fill="${SURFACE}" stroke="${color}" stroke-width="2.5" /><text x="${point.x}" y="${
          point.value >= 0 ? point.y - 12 : point.y + 20
        }" text-anchor="middle" font-family="${FONT}" font-size="11" font-weight="600" fill="${INK}">${formatNumber(
          point.value,
        )}</text>`,
    )
    .join("");
  return `${titleBlock(spec, width)}${renderAxes(spec, plot, scale)}<path d="${areaPath}" fill="${color}" fill-opacity="0.08" /><path d="${linePath}" fill="none" stroke="${color}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" />${dots}`;
}

function renderPieChart(spec: ChartSpec, width: number, height: number): string {
  const colors = CHART_PALETTES[spec.palette] ?? CHART_PALETTES.ocean;
  const total = spec.values.reduce(
    (sum, value) => sum + Math.max(0, Number.isFinite(value) ? value : 0),
    0,
  );
  const top = spec.title.trim() ? 64 : 28;
  const legendHeight = Math.min(160, Math.max(60, spec.labels.length * 22 + 16));
  const radius = Math.max(40, Math.min((height - top - legendHeight) / 2 - 12, width / 2 - 60));
  const cx = width / 2;
  const cy = top + radius + 12;
  const parts: string[] = [titleBlock(spec, width)];
  if (total <= 0) {
    parts.push(
      `<circle cx="${cx}" cy="${cy}" r="${radius}" fill="none" stroke="${GRID}" stroke-width="20" />`,
      `<text x="${cx}" y="${cy + 5}" text-anchor="middle" font-family="${FONT}" font-size="14" fill="${MUTED}">No data</text>`,
    );
    return parts.join("");
  }
  let angle = -Math.PI / 2;
  spec.labels.forEach((_, index) => {
    const value = Math.max(0, Number.isFinite(spec.values[index]) ? spec.values[index] : 0);
    if (value <= 0) return;
    const portion = value / total;
    const end = angle + portion * Math.PI * 2;
    const largeArc = portion > 0.5 ? 1 : 0;
    const x1 = cx + radius * Math.cos(angle);
    const y1 = cy + radius * Math.sin(angle);
    const x2 = cx + radius * Math.cos(end);
    const y2 = cy + radius * Math.sin(end);
    const color = colors[index % colors.length];
    if (portion >= 0.9999) {
      parts.push(`<circle cx="${cx}" cy="${cy}" r="${radius}" fill="${color}" />`);
    } else {
      parts.push(
        `<path d="M ${cx} ${cy} L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2} Z" fill="${color}" stroke="${SURFACE}" stroke-width="2" />`,
      );
    }
    angle = end;
  });
  // Donut hole for a cleaner look.
  parts.push(`<circle cx="${cx}" cy="${cy}" r="${radius * 0.52}" fill="${SURFACE}" />`);
  parts.push(
    `<text x="${cx}" y="${cy - 4}" text-anchor="middle" font-family="${FONT}" font-size="22" font-weight="700" fill="${INK}">${formatNumber(total)}</text>`,
    `<text x="${cx}" y="${cy + 18}" text-anchor="middle" font-family="${FONT}" font-size="11" fill="${MUTED}">Total</text>`,
  );

  const legendTop = cy + radius + 18;
  const columns = width >= 560 ? 2 : 1;
  const itemsPerColumn = Math.ceil(spec.labels.length / columns);
  const columnWidth = (width - 56) / columns;
  spec.labels.forEach((label, index) => {
    const column = Math.floor(index / Math.max(1, itemsPerColumn));
    const row = index % Math.max(1, itemsPerColumn);
    const x = 28 + column * columnWidth;
    const y = legendTop + row * 22;
    if (y > height - 10) return;
    const color = colors[index % colors.length];
    const value = Number.isFinite(spec.values[index]) ? spec.values[index] : 0;
    parts.push(
      `<rect x="${x}" y="${y - 9}" width="10" height="10" rx="2" fill="${color}" />`,
      `<text x="${x + 16}" y="${y}" font-family="${FONT}" font-size="11" fill="${INK}">${escapeXml(
        truncateLabel(label, Math.max(8, Math.floor(columnWidth / 8) - 6)),
      )}</text>`,
      `<text x="${x + columnWidth - 10}" y="${y}" text-anchor="end" font-family="${FONT}" font-size="11" fill="${MUTED}">${formatNumber(
        value,
      )}</text>`,
    );
  });
  return parts.join("");
}

export function normalizeChartSpec(input: Partial<ChartSpec> | null | undefined): ChartSpec {
  const spec = input ?? {};
  const labels = Array.isArray(spec.labels)
    ? spec.labels.map((label) => String(label ?? ""))
    : DEFAULT_CHART_SPEC.labels;
  const values = Array.isArray(spec.values)
    ? spec.values.map((value) => (Number.isFinite(Number(value)) ? Number(value) : 0))
    : DEFAULT_CHART_SPEC.values;
  const length = Math.max(labels.length, values.length, 1);
  const normalizedLabels = Array.from(
    { length },
    (_, index) => labels[index] ?? `Item ${index + 1}`,
  );
  const normalizedValues = Array.from({ length }, (_, index) => values[index] ?? 0);
  const type: ChartType = spec.type === "line" || spec.type === "pie" ? spec.type : "bar";
  const palette =
    spec.palette && spec.palette in CHART_PALETTES ? (spec.palette as ChartPalette) : "ocean";
  return {
    type,
    title: typeof spec.title === "string" ? spec.title.slice(0, 120) : "",
    labels: normalizedLabels.slice(0, 16),
    values: normalizedValues.slice(0, 16),
    width: safeWidth(Number(spec.width)),
    height: safeHeight(Number(spec.height)),
    palette,
  };
}

export function chartToSvg(input: ChartSpec): string {
  const spec = normalizeChartSpec(input);
  const width = spec.width;
  const height = spec.height;
  let body: string;
  if (spec.type === "pie") body = renderPieChart(spec, width, height);
  else if (spec.type === "line") body = renderLineChart(spec, width, height);
  else body = renderBarChart(spec, width, height);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeXml(
    spec.title || "Chart",
  )}"><rect width="${width}" height="${height}" rx="14" fill="${SURFACE}" /><rect x="0.5" y="0.5" width="${width - 1}" height="${
    height - 1
  }" rx="13.5" fill="none" stroke="#e2e8f0" />${body}</svg>`;
}

export function chartToDataUrl(spec: ChartSpec): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(chartToSvg(spec))}`;
}

export function parseChartSpec(value: unknown): ChartSpec | null {
  if (typeof value !== "string" || !value.trim()) return null;
  try {
    const parsed = JSON.parse(value) as Partial<ChartSpec>;
    if (!parsed || !Array.isArray(parsed.labels) || !Array.isArray(parsed.values)) return null;
    return normalizeChartSpec(parsed);
  } catch {
    return null;
  }
}
