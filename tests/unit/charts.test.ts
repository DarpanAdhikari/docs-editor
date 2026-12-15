import { describe, expect, it } from "vitest";
import {
  chartToDataUrl,
  chartToSvg,
  DEFAULT_CHART_SPEC,
  normalizeChartSpec,
  parseChartSpec,
} from "@/lib/charts";

describe("chart specs", () => {
  it("normalizes missing values", () => {
    const spec = normalizeChartSpec(null);
    expect(spec.type).toBe(DEFAULT_CHART_SPEC.type);
    expect(spec.labels.length).toBeGreaterThan(0);
    expect(spec.values.length).toBe(spec.labels.length);
  });

  it("clamps dimensions and rejects unknown palettes", () => {
    const spec = normalizeChartSpec({
      width: 10,
      height: 99999,
      palette: "rainbow" as never,
      type: "scatter" as never,
    });
    expect(spec.width).toBe(320);
    expect(spec.height).toBe(1200);
    expect(spec.palette).toBe("ocean");
    expect(spec.type).toBe("bar");
  });

  it("pads labels and values to the same length", () => {
    const spec = normalizeChartSpec({ labels: ["Jan", "Feb", "Mar"], values: [1, 2] });
    expect(spec.values).toEqual([1, 2, 0]);
  });

  it("round-trips through its JSON attribute", () => {
    const parsed = parseChartSpec(JSON.stringify({ ...DEFAULT_CHART_SPEC, title: "Sales" }));
    expect(parsed?.title).toBe("Sales");
    expect(parseChartSpec("not json")).toBeNull();
    expect(parseChartSpec(JSON.stringify({ title: "No data" }))).toBeNull();
  });

  it("renders an SVG data URL", () => {
    const svg = chartToSvg(DEFAULT_CHART_SPEC);
    expect(svg.startsWith("<svg")).toBe(true);
    expect(svg).toContain("viewBox");
    const url = chartToDataUrl(DEFAULT_CHART_SPEC);
    expect(url.startsWith("data:image/svg+xml;charset=utf-8,")).toBe(true);
    expect(decodeURIComponent(url.split(",")[1])).toContain("</svg>");
  });
});
