import type { Node as ProseMirrorNode } from "@tiptap/pm/model";

export interface OutlineItem {
  /** Document position of the heading node (before its content). */
  pos: number;
  level: number;
  text: string;
}

/** Collect the headings of a ProseMirror document in reading order. */
export function getOutline(doc: ProseMirrorNode): OutlineItem[] {
  const items: OutlineItem[] = [];
  doc.descendants((node, pos) => {
    if (node.type.name !== "heading") return;
    const level = Number(node.attrs.level);
    const text = node.textContent.replace(/\s+/g, " ").trim();
    if (!text || !Number.isFinite(level)) return false;
    items.push({ pos, level: Math.min(6, Math.max(1, level)), text });
    return false;
  });
  return items;
}
