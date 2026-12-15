import type { JSONContent } from "@tiptap/core";
import { htmlToDocument, markdownToDocument } from "@/editor/parse";
import {
  DOC_FORMAT,
  isMeroDocumentFile,
  isTiptapDocument,
  normalizePageSettings,
  type PageSettings,
} from "./document";
import { escapeHtml } from "./export";
import { titleFromFileName } from "./utils";

export interface ImportedDocument {
  title: string;
  content: JSONContent;
  pageSettings?: PageSettings;
  warnings: string[];
}

const MAX_FILE_BYTES = 60 * 1024 * 1024;

function readFileAsText(file: File): Promise<string> {
  return file.text();
}

function decodeLegacyMyDoc(encryptedContent: string): string {
  const encryptionKey = 145324;
  let output = "";
  for (let index = 0; index < encryptedContent.length; index += 1) {
    output += String.fromCharCode(encryptedContent.charCodeAt(index) ^ encryptionKey);
  }
  return output;
}

function rewriteLegacyImagePaths(html: string): string {
  const base = import.meta.env.BASE_URL || "/";
  return html.replace(
    /(\s(?:src|href)=")(?:\.\/)?assets\/images\/([^"]+)(")/gi,
    (_match, start: string, file: string, end: string) => `${start}${base}images/${file}${end}`,
  );
}

function textToHtml(text: string): string {
  const normalized = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  return normalized
    .split(/\n{2,}/)
    .map((block) => {
      const escaped = escapeHtml(block).replace(/\n/g, "<br>");
      return `<p>${escaped || "<br>"}</p>`;
    })
    .join("");
}

function normalizePathExtension(name: string): string {
  const dot = name.lastIndexOf(".");
  return dot === -1 ? "" : name.slice(dot).toLowerCase();
}

export async function importFile(file: File): Promise<ImportedDocument> {
  if (file.size > MAX_FILE_BYTES) {
    throw new Error("That file is larger than 60 MB.");
  }
  const extension = normalizePathExtension(file.name);
  const title = titleFromFileName(file.name);
  const warnings: string[] = [];

  switch (extension) {
    case ".mydoc": {
      const encrypted = await readFileAsText(file);
      const html = rewriteLegacyImagePaths(decodeLegacyMyDoc(encrypted));
      warnings.push("Legacy .mydoc formatting may be simplified during import.");
      return { title, content: htmlToDocument(html), warnings };
    }
    case ".docx": {
      const mammoth = await import("mammoth");
      const result = await mammoth.convertToHtml({ arrayBuffer: await file.arrayBuffer() });
      for (const message of result.messages) {
        if (message.type === "warning" || message.type === "error") warnings.push(message.message);
      }
      return { title, content: htmlToDocument(result.value), warnings };
    }
    case ".html":
    case ".htm": {
      const html = await readFileAsText(file);
      return { title, content: htmlToDocument(html), warnings };
    }
    case ".md":
    case ".markdown": {
      const markdown = await readFileAsText(file);
      return { title, content: markdownToDocument(markdown), warnings };
    }
    case ".txt":
    case ".text": {
      const text = await readFileAsText(file);
      return { title, content: htmlToDocument(textToHtml(text)), warnings };
    }
    case ".mero":
    case ".json": {
      const raw = await readFileAsText(file);
      let parsed: unknown;
      try {
        parsed = JSON.parse(raw);
      } catch {
        throw new Error("That file does not contain valid JSON.");
      }
      if (isMeroDocumentFile(parsed)) {
        return {
          title: parsed.title || title,
          content: parsed.content,
          pageSettings: normalizePageSettings(parsed.pageSettings),
          warnings,
        };
      }
      if (isTiptapDocument(parsed)) {
        return { title, content: parsed, warnings };
      }
      throw new Error("That JSON file is not a Mero Document file.");
    }
    default: {
      throw new Error(
        `Unsupported file type "${extension || "unknown"}". Import DOCX, MD, HTML, TXT, or .mero files.`,
      );
    }
  }
}

export function buildImportFormatHint(): string {
  return ["DOCX", "MD", "HTML", "TXT", ".mero"].join(", ");
}

export { DOC_FORMAT };
