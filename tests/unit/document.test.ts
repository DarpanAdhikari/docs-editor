import { describe, expect, it } from "vitest";
import {
  createDocumentRecord,
  DOC_FORMAT,
  documentColorsForBackground,
  documentCssVariables,
  emptyDocumentContent,
  isMeroDocumentFile,
  isTiptapDocument,
  jsonToPlainText,
  metaFromRecord,
  normalizeHexColor,
  normalizePageSettings,
  pageDimensions,
  pageSizeLabel,
} from "@/lib/document";

const SAMPLE = {
  type: "doc",
  content: [
    { type: "heading", attrs: { level: 1 }, content: [{ type: "text", text: "Mero Document" }] },
    {
      type: "paragraph",
      content: [
        { type: "text", text: "A small " },
        { type: "text", marks: [{ type: "bold" }], text: "offline" },
        { type: "text", text: " editor." },
      ],
    },
  ],
};

describe("page settings", () => {
  it("uses safe defaults for missing values", () => {
    expect(normalizePageSettings(undefined)).toEqual({
      size: "A4",
      orientation: "portrait",
      marginMm: 20,
      background: "#ffffff",
    });
  });

  it("clamps margins and validates the paper size", () => {
    const settings = normalizePageSettings({
      size: "Legal",
      orientation: "landscape",
      marginMm: 999,
      background: "#abc",
    });
    expect(settings).toEqual({
      size: "Legal",
      orientation: "landscape",
      marginMm: 60,
      background: "#aabbcc",
    });
  });

  it("swaps dimensions for landscape paper", () => {
    const portrait = pageDimensions({ ...normalizePageSettings({}), size: "A4" });
    const landscape = pageDimensions({
      ...normalizePageSettings({}),
      orientation: "landscape",
    });
    expect(portrait).toEqual({ widthMm: 210, heightMm: 297 });
    expect(landscape).toEqual({ widthMm: 297, heightMm: 210 });
  });

  it("labels the page format", () => {
    expect(pageSizeLabel(normalizePageSettings({ size: "Letter" }))).toBe("Letter · Portrait");
  });

  it("normalizes hex colours", () => {
    expect(normalizeHexColor("#ABC")).toBe("#aabbcc");
    expect(normalizeHexColor("red")).toBe("#ffffff");
  });

  it("creates CSS variables for the sheet", () => {
    const variables = documentCssVariables(normalizePageSettings({ marginMm: 25 }));
    expect(variables["--page-width"]).toBe("210mm");
    expect(variables["--page-padding"]).toBe("25mm");
    expect(variables["--page-background"]).toBe("#ffffff");
  });

  it("selects light text for dark page backgrounds", () => {
    const colors = documentColorsForBackground("#1e293b");
    expect(colors.text).toBe("#f8fafc");
  });
});

describe("document text", () => {
  it("converts TipTap JSON to plain text", () => {
    expect(jsonToPlainText(SAMPLE)).toBe("Mero Document\nA small offline editor.");
  });

  it("builds a document record with metadata", () => {
    const record = createDocumentRecord({ title: "  Test document  ", content: SAMPLE });
    expect(record.title).toBe("Test document");
    expect(record.id).toMatch(/^doc_/);
    const meta = metaFromRecord(record);
    expect(meta.wordCount).toBe(6);
    expect(meta.excerpt).toContain("Mero Document");
  });

  it("provides an empty document body", () => {
    expect(emptyDocumentContent()).toEqual({ type: "doc", content: [{ type: "paragraph" }] });
  });
});

describe("document file validation", () => {
  it("accepts Mero backups", () => {
    expect(
      isMeroDocumentFile({
        format: DOC_FORMAT,
        version: 2,
        title: "Backup",
        content: SAMPLE,
      }),
    ).toBe(true);
  });

  it("rejects unrelated JSON", () => {
    expect(isMeroDocumentFile({ format: "other", content: SAMPLE })).toBe(false);
    expect(isTiptapDocument({ type: "paragraph" })).toBe(false);
    expect(isTiptapDocument(SAMPLE)).toBe(true);
  });
});
