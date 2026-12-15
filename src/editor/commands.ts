import type { Editor, JSONContent } from "@tiptap/core";
import type { ImageAlign } from "./media";

export interface SavedSelection {
  from: number;
  to: number;
}

export function saveSelection(editor: Editor): SavedSelection {
  return { from: editor.state.selection.from, to: editor.state.selection.to };
}

export interface InsertableImage {
  src: string;
  alt?: string;
  title?: string | null;
  width?: number | null;
  height?: number | null;
  align?: ImageAlign;
  chart?: string;
  drawing?: boolean;
}

export function imageNode(attrs: InsertableImage): JSONContent {
  return {
    type: "image",
    attrs: {
      src: attrs.src,
      alt: attrs.alt ?? null,
      title: attrs.title ?? null,
      width: attrs.width ?? null,
      height: attrs.height ?? null,
      align: attrs.align ?? "center",
      chart: attrs.chart ?? null,
      drawing: attrs.drawing ?? false,
    },
  };
}

/** Insert one or more block images at the cursor or at a saved range. */
export function insertImages(
  editor: Editor,
  images: InsertableImage[],
  selection?: SavedSelection,
): void {
  if (images.length === 0) return;
  const nodes = images.map(imageNode);
  const chain = editor.chain().focus();
  if (selection) {
    chain.insertContentAt(selection, nodes).run();
  } else {
    chain.insertContent(nodes).run();
  }
}

/** Update the attributes of an image node at a known document position. */
export function updateImageNodeAt(
  editor: Editor,
  position: number,
  attrs: Record<string, unknown>,
): boolean {
  const node = editor.state.doc.nodeAt(position);
  if (node?.type.name !== "image") return false;
  const transaction = editor.state.tr.setNodeMarkup(position, undefined, {
    ...node.attrs,
    ...attrs,
  });
  editor.view.dispatch(transaction);
  return true;
}

/** Replace a document range with plain text, preserving common marks. */
export function replaceTextRange(
  editor: Editor,
  from: number,
  to: number,
  replacement: string,
): void {
  const { state } = editor;
  const safeFrom = Math.max(0, Math.min(from, state.doc.content.size));
  const safeTo = Math.max(safeFrom, Math.min(to, state.doc.content.size));
  let marks: Parameters<typeof state.schema.text>[1];
  try {
    const $from = state.doc.resolve(safeFrom);
    const $to = state.doc.resolve(safeTo);
    marks = $from.marksAcross($to) ?? $from.marks();
  } catch {
    marks = undefined;
  }
  const textNode = state.schema.text(replacement, marks);
  const transaction = state.tr.replaceWith(safeFrom, safeTo, textNode);
  editor.view.dispatch(transaction);
  editor.view.focus();
}

function escapePlainText(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Insert plain text as paragraphs (line breaks become hard breaks), never as HTML. */
export function insertTextAtSelection(
  editor: Editor,
  text: string,
  selection?: SavedSelection,
): void {
  const html = text
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .split(/\n{2,}/)
    .map((paragraph) => `<p>${escapePlainText(paragraph).replace(/\n/g, "<br>") || "<br>"}</p>`)
    .join("");
  if (selection) {
    editor.chain().focus().insertContentAt(selection, html).run();
  } else {
    editor.chain().focus().insertContent(html).run();
  }
}

export interface SpellWordTarget {
  word: string;
  from: number;
  to: number;
}

/** Resolve the misspelled word that was clicked (a decoration span) to doc positions. */
export function spellWordFromEvent(
  editor: Editor,
  target: EventTarget | null,
): SpellWordTarget | null {
  const element = target instanceof Element ? target.closest(".spell-error") : null;
  if (!(element instanceof HTMLElement) || !editor.view.dom.contains(element)) return null;
  const word = element.textContent ?? "";
  if (!word) return null;
  try {
    const from = editor.view.posAtDOM(element, 0);
    const to = from + word.length;
    if (editor.state.doc.textBetween(from, to) !== word) return null;
    return { word, from, to };
  } catch {
    return null;
  }
}

export function imageSelection(editor: Editor): {
  selected: boolean;
  attrs: Record<string, unknown>;
} {
  if (!editor.isActive("image")) return { selected: false, attrs: {} };
  return { selected: true, attrs: editor.getAttributes("image") };
}

export type TextTransform = "uppercase" | "lowercase" | "capitalize";

function transformText(value: string, transform: TextTransform): string {
  if (transform === "uppercase") return value.toLocaleUpperCase();
  if (transform === "lowercase") return value.toLocaleLowerCase();
  return value.replace(/(^|[^\p{L}\p{N}])(\p{L})/gu, (_match, prefix: string, letter: string) => {
    return `${prefix}${letter.toLocaleUpperCase()}`;
  });
}

/**
 * Change the case of every selected text node in place. Working on the text
 * nodes keeps marks, links and multi-paragraph selections intact.
 */
export function transformSelection(editor: Editor, transform: TextTransform): boolean {
  const { state, view } = editor;
  const { from, to, empty } = state.selection;
  if (empty) return false;

  const changes: Array<{ from: number; to: number; text: string }> = [];
  state.doc.nodesBetween(from, to, (node, position) => {
    if (!node.isText || !node.text) return;
    const start = Math.max(from, position);
    const end = Math.min(to, position + node.text.length);
    if (start >= end) return;
    const segment = node.text.slice(start - position, end - position);
    const transformed = transformText(segment, transform);
    if (transformed !== segment) changes.push({ from: start, to: end, text: transformed });
  });

  if (changes.length === 0) return false;
  const transaction = state.tr;
  for (let index = changes.length - 1; index >= 0; index -= 1) {
    const change = changes[index];
    transaction.insertText(change.text, change.from, change.to);
  }
  view.dispatch(transaction);
  view.focus();
  return true;
}

export function getSelectedImageElement(editor: Editor): HTMLImageElement | null {
  const node = editor.view.dom.querySelector("img.ProseMirror-selectednode");
  return node instanceof HTMLImageElement ? node : null;
}
