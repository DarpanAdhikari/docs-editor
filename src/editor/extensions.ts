import type { Extensions } from "@tiptap/core";
import { Highlight } from "@tiptap/extension-highlight";
import { Placeholder } from "@tiptap/extension-placeholder";
import { Subscript } from "@tiptap/extension-subscript";
import { Superscript } from "@tiptap/extension-superscript";
import { TableKit } from "@tiptap/extension-table";
import { TaskItem } from "@tiptap/extension-task-item";
import { TaskList } from "@tiptap/extension-task-list";
import { TextAlign } from "@tiptap/extension-text-align";
import { TextStyleKit } from "@tiptap/extension-text-style";
import { Typography } from "@tiptap/extension-typography";
import { Markdown } from "@tiptap/markdown";
import StarterKit from "@tiptap/starter-kit";
import { Indent } from "./indent";
import { MeroImage } from "./media";
import { SearchAndReplace } from "./search";
import { NepaliSpellcheck, type SpellcheckStatus } from "./spellcheck";

export interface CreateExtensionsOptions {
  placeholder?: string;
  spellcheckEnabled?: boolean;
  personalWords?: string[];
  onSpellcheckStatus?: (status: SpellcheckStatus) => void;
  onSpellcheckInvalid?: (invalidWords: string[]) => void;
}

/**
 * Schema-bearing extensions used by both the live editor and one-off HTML
 * parsing (imports/templates). Fresh instances are returned per call.
 */
export function createBaseExtensions(placeholder = "Start writing…"): Extensions {
  return [
    StarterKit.configure({
      heading: { levels: [1, 2, 3, 4, 5, 6] },
      link: {
        openOnClick: false,
        autolink: true,
        linkOnPaste: true,
        markdownLinks: true,
        defaultProtocol: "https",
        HTMLAttributes: {
          rel: "noopener noreferrer nofollow",
          target: "_blank",
        },
      },
    }),
    TextStyleKit,
    TextAlign.configure({ types: ["heading", "paragraph"] }),
    Highlight.configure({ multicolor: true }),
    Subscript,
    Superscript,
    Typography,
    Indent,
    MeroImage.configure({
      inline: false,
      allowBase64: true,
      resize: {
        enabled: true,
        directions: ["top-left", "top-right", "bottom-left", "bottom-right"],
        minWidth: 48,
        minHeight: 48,
        alwaysPreserveAspectRatio: true,
      },
    }),
    TableKit.configure({
      table: {
        resizable: true,
        lastColumnResizable: true,
        cellMinWidth: 80,
        allowTableNodeSelection: true,
      },
    }),
    TaskList,
    TaskItem.configure({ nested: true }),
    Placeholder.configure({
      placeholder,
      showOnlyCurrent: true,
    }),
    Markdown.configure({
      indentation: { style: "space", size: 2 },
    }),
  ];
}

export function createExtensions(options: CreateExtensionsOptions = {}): Extensions {
  return [
    ...createBaseExtensions(options.placeholder),
    SearchAndReplace,
    NepaliSpellcheck.configure({
      initialEnabled: options.spellcheckEnabled ?? true,
      personalWords: options.personalWords ?? [],
      onStatusChange: options.onSpellcheckStatus,
      onInvalidChange: options.onSpellcheckInvalid,
    }),
  ];
}
