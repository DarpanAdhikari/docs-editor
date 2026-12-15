import { describe, expect, it } from "vitest";
import { DOCUMENT_TEMPLATES, getTemplateById, TEMPLATE_CATEGORIES } from "@/editor/templates";
import {
  clamp,
  formatBytes,
  formatRelativeTime,
  sanitizeFileName,
  titleFromFileName,
} from "@/lib/utils";

describe("utils", () => {
  it("clamps values", () => {
    expect(clamp(5, 0, 3)).toBe(3);
    expect(clamp(-2, 0, 3)).toBe(0);
  });

  it("formats byte sizes", () => {
    expect(formatBytes(0)).toBe("0 KB");
    expect(formatBytes(1024)).toBe("1 KB");
    expect(formatBytes(5 * 1024 * 1024)).toBe("5 MB");
  });

  it("formats relative timestamps", () => {
    const now = Date.now();
    expect(formatRelativeTime(now - 5000, now)).toBe("just now");
    expect(formatRelativeTime(now - 5 * 60_000, now)).toBe("5 min ago");
    expect(formatRelativeTime(now - 2 * 3_600_000, now)).toBe("2 hr ago");
  });

  it("creates safe download file names", () => {
    expect(sanitizeFileName("My: report?")).toBe("My report");
    expect(sanitizeFileName("")).toBe("document");
  });

  it("derives a title from a file name", () => {
    expect(titleFromFileName("meeting_notes-2026.md")).toBe("meeting notes 2026");
    expect(titleFromFileName(".md")).toBe("Untitled document");
  });
});

describe("templates", () => {
  it("ships unique templates with previews", () => {
    const ids = new Set(DOCUMENT_TEMPLATES.map((template) => template.id));
    expect(ids.size).toBe(DOCUMENT_TEMPLATES.length);
    for (const template of DOCUMENT_TEMPLATES) {
      expect(template.html.length).toBeGreaterThan(50);
      expect(template.defaultTitle.length).toBeGreaterThan(0);
      expect(template.category.length).toBeGreaterThan(0);
    }
  });

  it("lists categories and finds templates by id", () => {
    expect(TEMPLATE_CATEGORIES[0]).toBe("All");
    const first = DOCUMENT_TEMPLATES[0];
    expect(getTemplateById(first.id)).toBe(first);
    expect(getTemplateById("missing")).toBeUndefined();
  });
});
