import type { JSONContent } from "@tiptap/core";
import { generateJSON } from "@tiptap/html";
import { marked } from "marked";
import { emptyDocumentContent } from "@/lib/document";
import { sanitizeHtml } from "@/lib/sanitize";
import { createBaseExtensions } from "./extensions";

function normalizeGenerated(value: unknown): JSONContent {
  if (
    value &&
    typeof value === "object" &&
    (value as JSONContent).type === "doc" &&
    ((value as JSONContent).content === undefined || Array.isArray((value as JSONContent).content))
  ) {
    return value as JSONContent;
  }
  return emptyDocumentContent();
}

/** Sanitize HTML and parse it into TipTap JSON using the editor schema. */
export function htmlToDocument(html: string): JSONContent {
  try {
    return normalizeGenerated(generateJSON(sanitizeHtml(html), createBaseExtensions("")));
  } catch (error) {
    console.error("Could not parse HTML:", error);
    return emptyDocumentContent();
  }
}

/** Parse Markdown (GitHub-flavored) into TipTap JSON. */
export function markdownToDocument(markdown: string): JSONContent {
  const html = marked.parse(markdown, { async: false, gfm: true, breaks: false });
  return htmlToDocument(typeof html === "string" ? html : "");
}
