import type { Editor, JSONContent } from "@tiptap/core";
import { countCharacters, countWords, jsonToPlainText, readingTimeMinutes } from "@/lib/document";

export interface DocumentStats {
  words: number;
  characters: number;
  readingMinutes: number;
  paragraphs: number;
  headings: number;
  images: number;
  tables: number;
  links: number;
}

export interface SelectionStats {
  words: number;
  characters: number;
}

const EMPTY_STATS: DocumentStats = {
  words: 0,
  characters: 0,
  readingMinutes: 0,
  paragraphs: 0,
  headings: 0,
  images: 0,
  tables: 0,
  links: 0,
};

function walk(content: JSONContent, stats: DocumentStats, parentType?: string): void {
  if (content.type === "paragraph") stats.paragraphs += 1;
  if (content.type === "heading") {
    stats.headings += 1;
    stats.paragraphs += 1;
  }
  if (content.type === "image") stats.images += 1;
  if (content.type === "table" && parentType !== "tableCell") stats.tables += 1;
  for (const mark of content.marks ?? []) {
    if (mark.type === "link") {
      stats.links += 1;
      break;
    }
  }
  for (const child of content.content ?? []) walk(child, stats, content.type);
}

/** Counts used by the status bar, the statistics dialog and the library. */
export function computeDocumentStats(content: JSONContent): DocumentStats {
  if (!content) return { ...EMPTY_STATS };
  const stats: DocumentStats = { ...EMPTY_STATS };
  const text = jsonToPlainText(content);
  stats.words = countWords(text);
  stats.characters = countCharacters(text);
  stats.readingMinutes = readingTimeMinutes(stats.words);
  walk(content, stats);
  return stats;
}

export function computeSelectionStats(editor: Editor): SelectionStats | null {
  const { from, to, empty } = editor.state.selection;
  if (empty) return null;
  const text = editor.state.doc.textBetween(from, to, "\n", "\n");
  const words = countWords(text);
  const characters = countCharacters(text);
  if (words === 0 && characters === 0) return null;
  return { words, characters };
}
