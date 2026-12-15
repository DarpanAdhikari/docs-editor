import { Extension } from "@tiptap/core";
import type { EditorState, Transaction } from "@tiptap/pm/state";

export const INDENT_STEP_EM = 1.75;
export const MAX_INDENT = 8;

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    indent: {
      /** Increase the left indent of the selected blocks. */
      indent: () => ReturnType;
      /** Decrease the left indent of the selected blocks. */
      outdent: () => ReturnType;
    };
  }
}

function clampIndent(value: number): number {
  return Math.min(MAX_INDENT, Math.max(0, Math.round(value)));
}

function selectionRange(state: EditorState): { from: number; to: number } {
  const { from, to, empty, $from } = state.selection;
  if (!empty) return { from, to };
  // An empty selection still needs to include the whole textblock, otherwise
  // nodesBetween() never visits the paragraph/heading under the cursor.
  return { from: $from.before($from.depth), to: $from.after($from.depth) };
}

function applyIndent(state: EditorState, tr: Transaction, types: string[], delta: number): boolean {
  const { from, to } = selectionRange(state);
  let changed = false;

  tr.doc.nodesBetween(from, to, (node, position) => {
    if (!types.includes(node.type.name) || !node.isTextblock) return;
    const current = clampIndent(Number(node.attrs.indent) || 0);
    const next = clampIndent(current + delta);
    if (next === current) return false;
    tr.setNodeMarkup(position, undefined, { ...node.attrs, indent: next });
    changed = true;
    // Do not descend into the block's inline content.
    return false;
  });

  return changed;
}

/**
 * Paragraph/heading indentation. The value is stored in the document JSON and
 * rendered as an inline margin so it survives HTML exports and imports.
 */
export const Indent = Extension.create({
  name: "indent",

  addOptions() {
    return {
      types: ["paragraph", "heading"],
    };
  },

  addGlobalAttributes() {
    return [
      {
        types: this.options.types,
        attributes: {
          indent: {
            default: 0,
            parseHTML: (element) => {
              const data = Number.parseInt(element.getAttribute("data-indent") ?? "", 10);
              if (Number.isFinite(data)) return clampIndent(data);
              const margin = element.style.marginLeft;
              if (!margin) return 0;
              const value = Number.parseFloat(margin);
              if (!Number.isFinite(value)) return 0;
              return clampIndent(margin.endsWith("em") ? value / INDENT_STEP_EM : value / 24);
            },
            renderHTML: (attributes) => {
              const value = clampIndent(Number(attributes.indent) || 0);
              if (value === 0) return {};
              return {
                "data-indent": String(value),
                style: `margin-left:${(value * INDENT_STEP_EM).toFixed(2)}em`,
              };
            },
          },
        },
      },
    ];
  },

  addCommands() {
    const types = this.options.types;
    return {
      indent:
        () =>
        ({ state, tr, dispatch }) => {
          const changed = applyIndent(state, tr, types, 1);
          if (changed && dispatch) dispatch(tr);
          return changed;
        },
      outdent:
        () =>
        ({ state, tr, dispatch }) => {
          const changed = applyIndent(state, tr, types, -1);
          if (changed && dispatch) dispatch(tr);
          return changed;
        },
    };
  },
});
