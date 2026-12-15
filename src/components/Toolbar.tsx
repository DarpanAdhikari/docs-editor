import type { Editor } from "@tiptap/core";
import { useEditorState } from "@tiptap/react";
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bold,
  BookOpen,
  ChartColumn,
  ChevronDown,
  Code,
  Eraser,
  Highlighter,
  ImageIcon,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListChecks,
  ListOrdered,
  Maximize2,
  MessageSquareQuote,
  Mic,
  Minus,
  MoreHorizontal,
  Palette,
  Pencil,
  Redo2,
  Rows3,
  Search,
  Settings2,
  Sparkles,
  SpellCheck,
  SquareCode,
  Strikethrough,
  Subscript,
  Superscript,
  Table2,
  TableCellsMerge,
  TableCellsSplit,
  TableProperties,
  Trash2,
  Type,
  Underline,
  Undo2,
} from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import { type TextTransform, transformSelection } from "@/editor/commands";
import {
  FONT_OPTIONS,
  FONT_SIZE_OPTIONS,
  HIGHLIGHT_SWATCHES,
  matchFontOption,
  TEXT_COLOR_SWATCHES,
} from "@/editor/fonts";
import type { SpellcheckStatus } from "@/editor/spellcheck";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover";
import { Kbd, Tooltip } from "./ui/tooltip";

type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

const HEADING_OPTIONS: Array<{ value: string; label: string }> = [
  { value: "paragraph", label: "Normal text" },
  { value: "h1", label: "Heading 1" },
  { value: "h2", label: "Heading 2" },
  { value: "h3", label: "Heading 3" },
  { value: "h4", label: "Heading 4" },
  { value: "h5", label: "Heading 5" },
  { value: "h6", label: "Heading 6" },
];

const LINE_HEIGHTS = ["1", "1.15", "1.5", "2", "2.5"];

const TABLE_SIZES = [
  { rows: 2, cols: 2 },
  { rows: 3, cols: 3 },
  { rows: 4, cols: 4 },
];

function ToolbarButton({
  label,
  shortcut,
  active,
  disabled,
  onClick,
  children,
  className,
}: {
  label: string;
  shortcut?: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Tooltip
      content={
        <span className="inline-flex items-center gap-1.5">
          {label}
          {shortcut ? <Kbd>{shortcut}</Kbd> : null}
        </span>
      }
    >
      <button
        type="button"
        aria-label={label}
        aria-pressed={active}
        disabled={disabled}
        onClick={onClick}
        className={cn(
          "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 disabled:pointer-events-none disabled:opacity-35",
          active && "bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary",
          className,
        )}
      >
        {children}
      </button>
    </Tooltip>
  );
}

function Divider() {
  return <span className="mx-1 h-5 w-px shrink-0 bg-border" aria-hidden="true" />;
}

interface ImageAttrs {
  src?: string;
  alt?: string | null;
  width?: number | string | null;
  height?: number | string | null;
  align?: string;
}

function ImageControls({ editor, attrs }: { editor: Editor; attrs: ImageAttrs }) {
  const [alt, setAlt] = useState(attrs.alt ?? "");
  useEffect(() => {
    setAlt(attrs.alt ?? "");
  }, [attrs.alt]);

  const commitAlt = () => {
    editor
      .chain()
      .focus()
      .updateAttributes("image", { alt: alt.trim() || null })
      .run();
  };

  return (
    <div className="no-scrollbar flex items-center gap-1 overflow-x-auto border-t border-border bg-muted/40 px-2 py-1">
      <span className="mr-1 inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
        <ImageIcon className="h-3.5 w-3.5" /> Image
      </span>
      <ToolbarButton
        label="Align image left"
        active={(attrs.align ?? "center") === "left"}
        onClick={() => editor.chain().focus().setImageAlign("left").run()}
      >
        <AlignLeft className="h-4 w-4" />
      </ToolbarButton>
      <ToolbarButton
        label="Centre image"
        active={(attrs.align ?? "center") === "center"}
        onClick={() => editor.chain().focus().setImageAlign("center").run()}
      >
        <AlignCenter className="h-4 w-4" />
      </ToolbarButton>
      <ToolbarButton
        label="Align image right"
        active={attrs.align === "right"}
        onClick={() => editor.chain().focus().setImageAlign("right").run()}
      >
        <AlignRight className="h-4 w-4" />
      </ToolbarButton>
      <ToolbarButton
        label="Reset image size"
        onClick={() =>
          editor.chain().focus().updateAttributes("image", { width: null, height: null }).run()
        }
      >
        <Maximize2 className="h-4 w-4" />
      </ToolbarButton>
      <span className="mx-1 h-5 w-px shrink-0 bg-border" aria-hidden="true" />
      <label className="flex min-w-0 flex-1 items-center gap-1.5 text-[11px] text-muted-foreground">
        <span className="shrink-0">Alt text</span>
        <input
          value={alt}
          onChange={(event) => setAlt(event.target.value)}
          onBlur={commitAlt}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              event.currentTarget.blur();
            }
          }}
          placeholder="Describe the image"
          className="h-7 w-full min-w-[120px] max-w-xs rounded-md border border-input bg-background px-2 text-xs text-foreground outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25"
        />
      </label>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="text-destructive hover:bg-destructive/10 hover:text-destructive"
        onClick={() => editor.chain().focus().deleteSelection().run()}
      >
        <Trash2 className="h-3.5 w-3.5" /> Remove
      </Button>
    </div>
  );
}

function ColorPicker({
  activeColor,
  swatches,
  title,
  onPick,
  onReset,
  icon,
  label,
}: {
  activeColor: string | undefined;
  swatches: string[];
  title: string;
  onPick: (color: string) => void;
  onReset: () => void;
  icon: ReactNode;
  label: string;
}) {
  const [custom, setCustom] = useState(activeColor ?? swatches[0]);
  return (
    <Popover>
      <Tooltip content={label}>
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-label={label}
            aria-pressed={Boolean(activeColor)}
            className={cn(
              "relative inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60",
              activeColor && "text-foreground",
            )}
          >
            {icon}
            <span
              aria-hidden="true"
              className="absolute bottom-1 left-1/2 h-[3px] w-4 -translate-x-1/2 rounded-full"
              style={{
                backgroundColor: activeColor ?? "currentColor",
                opacity: activeColor ? 1 : 0.35,
              }}
            />
          </button>
        </PopoverTrigger>
      </Tooltip>
      <PopoverContent className="w-56 p-3" align="start">
        <p className="mb-2 text-xs font-semibold text-foreground">{title}</p>
        <div className="grid grid-cols-6 gap-1.5">
          {swatches.map((swatch) => (
            <button
              key={swatch}
              type="button"
              onClick={() => onPick(swatch)}
              aria-label={`Use ${swatch}`}
              className={cn(
                "h-6 w-6 rounded-md border border-black/10 transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60",
                activeColor?.toLowerCase() === swatch.toLowerCase() &&
                  "ring-2 ring-primary ring-offset-1",
              )}
              style={{ backgroundColor: swatch }}
            />
          ))}
        </div>
        <div className="mt-3 flex items-center gap-2 border-t border-border pt-3">
          <input
            type="color"
            value={custom}
            onChange={(event) => {
              setCustom(event.target.value);
              onPick(event.target.value);
            }}
            aria-label={`Custom ${title.toLowerCase()}`}
            className="h-7 w-7"
          />
          <span className="min-w-0 flex-1 text-xs text-muted-foreground">Custom colour</span>
          <Button type="button" size="sm" variant="ghost" onClick={onReset}>
            Default
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

export interface ToolbarProps {
  editor: Editor;
  findOpen: boolean;
  onOpenFind: () => void;
  spellcheckEnabled: boolean;
  spellcheckStatus: SpellcheckStatus;
  invalidCount: number;
  onToggleSpellcheck: () => void;
  onOpenDictionary: () => void;
  onOpenPageSetup: () => void;
  onOpenLink: () => void;
  onOpenImage: () => void;
  onOpenChart: () => void;
  onOpenDrawing: () => void;
  onOpenVoice: () => void;
  onOpenStats: () => void;
  onOpenHtml: () => void;
}

export function Toolbar(props: ToolbarProps) {
  const {
    editor,
    findOpen,
    onOpenFind,
    spellcheckEnabled,
    spellcheckStatus,
    invalidCount,
    onToggleSpellcheck,
    onOpenDictionary,
    onOpenPageSetup,
    onOpenLink,
    onOpenImage,
    onOpenChart,
    onOpenDrawing,
    onOpenVoice,
    onOpenStats,
    onOpenHtml,
  } = props;

  const active = useEditorState({
    editor,
    selector: ({ editor: current }) => {
      const heading = [1, 2, 3, 4, 5, 6].find((level) => current.isActive("heading", { level })) as
        | HeadingLevel
        | undefined;
      const textStyle = current.getAttributes("textStyle") as {
        fontFamily?: string;
        fontSize?: string;
        lineHeight?: string;
        color?: string;
      };
      const align = current.isActive({ textAlign: "center" })
        ? "center"
        : current.isActive({ textAlign: "right" })
          ? "right"
          : current.isActive({ textAlign: "justify" })
            ? "justify"
            : "left";
      return {
        bold: current.isActive("bold"),
        italic: current.isActive("italic"),
        underline: current.isActive("underline"),
        strike: current.isActive("strike"),
        code: current.isActive("code"),
        superscript: current.isActive("superscript"),
        subscript: current.isActive("subscript"),
        bulletList: current.isActive("bulletList"),
        orderedList: current.isActive("orderedList"),
        taskList: current.isActive("taskList"),
        blockquote: current.isActive("blockquote"),
        codeBlock: current.isActive("codeBlock"),
        inTable: current.isActive("table"),
        heading: heading ?? null,
        align,
        fontFamily: textStyle.fontFamily,
        fontSize: textStyle.fontSize,
        lineHeight: textStyle.lineHeight,
        color: textStyle.color,
        highlight: current.getAttributes("highlight").color as string | undefined,
        canUndo: current.can().undo(),
        canRedo: current.can().redo(),
        image: current.isActive("image") ? (current.getAttributes("image") as ImageAttrs) : null,
        indent:
          Number(current.getAttributes("paragraph").indent ?? 0) > 0 ||
          (Boolean(current.isActive("heading")) &&
            Number(current.getAttributes("heading").indent ?? 0) > 0),
      };
    },
  });

  const state = active ?? {
    bold: false,
    italic: false,
    underline: false,
    strike: false,
    code: false,
    superscript: false,
    subscript: false,
    bulletList: false,
    orderedList: false,
    taskList: false,
    blockquote: false,
    codeBlock: false,
    inTable: false,
    heading: null,
    align: "left",
    fontFamily: undefined,
    fontSize: undefined,
    lineHeight: undefined,
    color: undefined,
    highlight: undefined,
    canUndo: false,
    canRedo: false,
    image: null,
    indent: false,
  };

  const fontOption = matchFontOption(state.fontFamily);
  const currentFontSize = state.fontSize
    ? String(Math.round(Number.parseFloat(state.fontSize)))
    : "";

  const setBlock = (value: string) => {
    const chain = editor.chain().focus();
    if (value === "paragraph") {
      chain.setParagraph().run();
      return;
    }
    const level = Number(value.slice(1)) as HeadingLevel;
    chain.toggleHeading({ level }).run();
  };

  const setLineHeight = (value: string) => {
    if (value === "default") editor.chain().focus().unsetLineHeight().run();
    else editor.chain().focus().setLineHeight(value).run();
  };

  const runTransform = (transform: TextTransform) => {
    transformSelection(editor, transform);
  };

  const insertTable = (rows: number, cols: number) => {
    editor.chain().focus().insertTable({ rows, cols, withHeaderRow: true }).run();
  };

  const spellDot =
    spellcheckStatus === "ready"
      ? "bg-emerald-500"
      : spellcheckStatus === "loading"
        ? "bg-amber-500"
        : spellcheckStatus === "error"
          ? "bg-destructive"
          : "bg-slate-400";

  return (
    <div className="shrink-0 border-b border-border bg-card">
      <div className="no-scrollbar flex items-center gap-0.5 overflow-x-auto px-2 py-1.5">
        <ToolbarButton
          label="Undo"
          shortcut="Ctrl Z"
          disabled={!state.canUndo}
          onClick={() => editor.chain().focus().undo().run()}
        >
          <Undo2 className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton
          label="Redo"
          shortcut="Ctrl Shift Z"
          disabled={!state.canRedo}
          onClick={() => editor.chain().focus().redo().run()}
        >
          <Redo2 className="h-4 w-4" />
        </ToolbarButton>

        <Divider />

        <DropdownMenu>
          <Tooltip content="Paragraph style">
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="inline-flex h-8 shrink-0 items-center gap-1 rounded-md px-2 text-xs font-medium text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
                aria-label="Paragraph style"
              >
                <Type className="h-3.5 w-3.5 text-muted-foreground" />
                <span className="w-16 truncate text-left">
                  {state.heading ? `Heading ${state.heading}` : "Normal"}
                </span>
                <ChevronDown className="h-3 w-3 text-muted-foreground" />
              </button>
            </DropdownMenuTrigger>
          </Tooltip>
          <DropdownMenuContent align="start" className="w-44">
            <DropdownMenuRadioGroup
              value={state.heading ? `h${state.heading}` : "paragraph"}
              onValueChange={setBlock}
            >
              {HEADING_OPTIONS.map((option) => (
                <DropdownMenuRadioItem key={option.value} value={option.value}>
                  <span
                    className={cn(
                      option.value === "paragraph" ? "text-sm" : "font-semibold",
                      option.value === "h1" && "text-base",
                      option.value === "h2" && "text-[15px]",
                      option.value === "h3" && "text-sm",
                      option.value === "h4" && "text-[13px]",
                      option.value === "h5" && "text-xs",
                      option.value === "h6" && "text-[11px] uppercase tracking-wide",
                    )}
                  >
                    {option.label}
                  </span>
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>

        <DropdownMenu>
          <Tooltip content="Font family">
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="inline-flex h-8 max-w-[112px] shrink-0 items-center gap-1 rounded-md px-2 text-xs font-medium text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
                aria-label="Font family"
              >
                <span className="truncate">{fontOption?.label ?? "Font"}</span>
                <ChevronDown className="h-3 w-3 shrink-0 text-muted-foreground" />
              </button>
            </DropdownMenuTrigger>
          </Tooltip>
          <DropdownMenuContent align="start" className="max-h-80 w-56 overflow-y-auto">
            <DropdownMenuLabel>Font family</DropdownMenuLabel>
            <DropdownMenuRadioGroup
              value={fontOption?.value ?? "default"}
              onValueChange={(value) => {
                if (value === "default") editor.chain().focus().unsetFontFamily().run();
                else editor.chain().focus().setFontFamily(value).run();
              }}
            >
              <DropdownMenuRadioItem value="default">Editor default</DropdownMenuRadioItem>
              {FONT_OPTIONS.map((option) => (
                <DropdownMenuRadioItem key={option.value} value={option.value}>
                  <span style={{ fontFamily: option.value }}>{option.label}</span>
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>

        <DropdownMenu>
          <Tooltip content="Font size">
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="inline-flex h-8 w-[52px] shrink-0 items-center justify-between gap-1 rounded-md px-2 text-xs font-medium text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
                aria-label="Font size"
              >
                <span>{currentFontSize || "Size"}</span>
                <ChevronDown className="h-3 w-3 shrink-0 text-muted-foreground" />
              </button>
            </DropdownMenuTrigger>
          </Tooltip>
          <DropdownMenuContent align="start" className="max-h-80 w-36 overflow-y-auto">
            <DropdownMenuRadioGroup
              value={currentFontSize || "default"}
              onValueChange={(value) => {
                if (value === "default") editor.chain().focus().unsetFontSize().run();
                else editor.chain().focus().setFontSize(`${value}px`).run();
              }}
            >
              <DropdownMenuRadioItem value="default">Default</DropdownMenuRadioItem>
              {FONT_SIZE_OPTIONS.map((size) => (
                <DropdownMenuRadioItem key={size} value={String(size)}>
                  {size} px
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>

        <Divider />

        <ToolbarButton
          label="Bold"
          shortcut="Ctrl B"
          active={state.bold}
          onClick={() => editor.chain().focus().toggleBold().run()}
        >
          <Bold className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton
          label="Italic"
          shortcut="Ctrl I"
          active={state.italic}
          onClick={() => editor.chain().focus().toggleItalic().run()}
        >
          <Italic className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton
          label="Underline"
          shortcut="Ctrl U"
          active={state.underline}
          onClick={() => editor.chain().focus().toggleUnderline().run()}
        >
          <Underline className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton
          label="Strikethrough"
          active={state.strike}
          onClick={() => editor.chain().focus().toggleStrike().run()}
        >
          <Strikethrough className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton
          label="Inline code"
          active={state.code}
          onClick={() => editor.chain().focus().toggleCode().run()}
        >
          <Code className="h-4 w-4" />
        </ToolbarButton>

        <ColorPicker
          title="Text colour"
          label="Text colour"
          activeColor={state.color}
          swatches={TEXT_COLOR_SWATCHES}
          onPick={(color) => editor.chain().focus().setColor(color).run()}
          onReset={() => editor.chain().focus().unsetColor().run()}
          icon={<Palette className="h-4 w-4" />}
        />
        <ColorPicker
          title="Highlight colour"
          label="Highlight"
          activeColor={state.highlight}
          swatches={HIGHLIGHT_SWATCHES}
          onPick={(color) => editor.chain().focus().setHighlight({ color }).run()}
          onReset={() => editor.chain().focus().unsetHighlight().run()}
          icon={<Highlighter className="h-4 w-4" />}
        />
        <ToolbarButton
          label="Clear formatting"
          onClick={() => editor.chain().focus().unsetAllMarks().run()}
        >
          <Eraser className="h-4 w-4" />
        </ToolbarButton>

        <Divider />

        <ToolbarButton
          label="Align left"
          active={state.align === "left"}
          onClick={() => editor.chain().focus().setTextAlign("left").run()}
        >
          <AlignLeft className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton
          label="Align centre"
          active={state.align === "center"}
          onClick={() => editor.chain().focus().setTextAlign("center").run()}
        >
          <AlignCenter className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton
          label="Align right"
          active={state.align === "right"}
          onClick={() => editor.chain().focus().setTextAlign("right").run()}
        >
          <AlignRight className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton
          label="Justify"
          active={state.align === "justify"}
          onClick={() => editor.chain().focus().setTextAlign("justify").run()}
        >
          <AlignJustify className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton
          label="Decrease indent"
          onClick={() => editor.chain().focus().outdent().run()}
        >
          <ArrowLeft className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton
          label="Increase indent"
          onClick={() => editor.chain().focus().indent().run()}
        >
          <ArrowRight className="h-4 w-4" />
        </ToolbarButton>

        <Divider />

        <ToolbarButton
          label="Bullet list"
          shortcut="Ctrl Shift 8"
          active={state.bulletList}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
        >
          <List className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton
          label="Numbered list"
          shortcut="Ctrl Shift 7"
          active={state.orderedList}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
        >
          <ListOrdered className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton
          label="Task list"
          active={state.taskList}
          onClick={() => editor.chain().focus().toggleTaskList().run()}
        >
          <ListChecks className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton
          label="Blockquote"
          active={state.blockquote}
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
        >
          <MessageSquareQuote className="h-4 w-4" />
        </ToolbarButton>

        <Divider />

        <ToolbarButton label="Insert link" shortcut="Ctrl K" onClick={onOpenLink}>
          <Link2 className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton label="Insert image" onClick={onOpenImage}>
          <ImagePlus className="h-4 w-4" />
        </ToolbarButton>
        <DropdownMenu>
          <Tooltip content="Table">
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label="Table"
                aria-pressed={state.inTable}
                className={cn(
                  "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60",
                  state.inTable &&
                    "bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary",
                )}
              >
                <Table2 className="h-4 w-4" />
              </button>
            </DropdownMenuTrigger>
          </Tooltip>
          <DropdownMenuContent align="start" className="w-56">
            <DropdownMenuLabel>Insert table</DropdownMenuLabel>
            {TABLE_SIZES.map((size) => (
              <DropdownMenuItem
                key={`${size.rows}x${size.cols}`}
                onSelect={() => insertTable(size.rows, size.cols)}
              >
                <Table2 className="h-4 w-4" /> {size.rows} × {size.cols} table
              </DropdownMenuItem>
            ))}
            {state.inTable ? (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuLabel>Table actions</DropdownMenuLabel>
                <DropdownMenuItem onSelect={() => editor.chain().focus().addRowBefore().run()}>
                  <ArrowUp className="h-4 w-4" /> Add row above
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => editor.chain().focus().addRowAfter().run()}>
                  <ArrowDown className="h-4 w-4" /> Add row below
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => editor.chain().focus().addColumnBefore().run()}>
                  <ArrowLeft className="h-4 w-4" /> Add column left
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => editor.chain().focus().addColumnAfter().run()}>
                  <ArrowRight className="h-4 w-4" /> Add column right
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => editor.chain().focus().mergeCells().run()}>
                  <TableCellsMerge className="h-4 w-4" /> Merge cells
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => editor.chain().focus().splitCell().run()}>
                  <TableCellsSplit className="h-4 w-4" /> Split cell
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => editor.chain().focus().toggleHeaderRow().run()}>
                  <TableProperties className="h-4 w-4" /> Toggle header row
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => editor.chain().focus().deleteRow().run()}>
                  <Rows3 className="h-4 w-4" /> Delete row
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => editor.chain().focus().deleteColumn().run()}>
                  <Rows3 className="h-4 w-4 rotate-90" /> Delete column
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={() => editor.chain().focus().deleteTable().run()}
                  className="text-destructive data-[highlighted]:text-destructive"
                >
                  <Trash2 className="h-4 w-4" /> Delete table
                </DropdownMenuItem>
              </>
            ) : null}
          </DropdownMenuContent>
        </DropdownMenu>
        <ToolbarButton label="Insert chart" onClick={onOpenChart}>
          <ChartColumn className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton label="Draw a sketch" onClick={onOpenDrawing}>
          <Pencil className="h-4 w-4" />
        </ToolbarButton>

        <Divider />

        <DropdownMenu>
          <Tooltip content="More formatting">
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label="More formatting options"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
              >
                <MoreHorizontal className="h-4 w-4" />
              </button>
            </DropdownMenuTrigger>
          </Tooltip>
          <DropdownMenuContent align="start" className="w-56">
            <DropdownMenuLabel>Formatting</DropdownMenuLabel>
            <DropdownMenuCheckboxItem
              checked={state.superscript}
              onCheckedChange={() => editor.chain().focus().toggleSuperscript().run()}
            >
              <Superscript className="h-4 w-4" /> Superscript
            </DropdownMenuCheckboxItem>
            <DropdownMenuCheckboxItem
              checked={state.subscript}
              onCheckedChange={() => editor.chain().focus().toggleSubscript().run()}
            >
              <Subscript className="h-4 w-4" /> Subscript
            </DropdownMenuCheckboxItem>
            <DropdownMenuCheckboxItem
              checked={state.codeBlock}
              onCheckedChange={() => editor.chain().focus().toggleCodeBlock().run()}
            >
              <SquareCode className="h-4 w-4" /> Code block
            </DropdownMenuCheckboxItem>
            <DropdownMenuSeparator />
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>
                <Type className="h-4 w-4" /> Text case
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent>
                <DropdownMenuItem onSelect={() => runTransform("uppercase")}>
                  <Sparkles className="h-4 w-4" /> UPPERCASE
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => runTransform("lowercase")}>
                  <Sparkles className="h-4 w-4" /> lowercase
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => runTransform("capitalize")}>
                  <Sparkles className="h-4 w-4" /> Capitalise Each Word
                </DropdownMenuItem>
              </DropdownMenuSubContent>
            </DropdownMenuSub>
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>
                <Rows3 className="h-4 w-4" /> Line height
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent>
                <DropdownMenuRadioGroup
                  value={state.lineHeight ?? "default"}
                  onValueChange={setLineHeight}
                >
                  <DropdownMenuRadioItem value="default">Default</DropdownMenuRadioItem>
                  {LINE_HEIGHTS.map((value) => (
                    <DropdownMenuRadioItem key={value} value={value}>
                      {value}
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuSubContent>
            </DropdownMenuSub>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => editor.chain().focus().setHorizontalRule().run()}>
              <Minus className="h-4 w-4" /> Horizontal rule
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={onOpenVoice}>
              <Mic className="h-4 w-4" /> Voice typing
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={onOpenStats}>
              <ChartColumn className="h-4 w-4" /> Document statistics
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={onOpenHtml}>
              <SquareCode className="h-4 w-4" /> View HTML
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <div className="sticky right-0 z-10 ml-auto flex shrink-0 items-center gap-0.5 bg-card pl-2">
          <ToolbarButton
            label="Find and replace"
            shortcut="Ctrl F"
            active={findOpen}
            onClick={onOpenFind}
          >
            <Search className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarButton
            label={
              spellcheckEnabled
                ? `Nepali spell check is on${invalidCount > 0 ? ` (${invalidCount} to review)` : ""}`
                : "Nepali spell check is off"
            }
            active={spellcheckEnabled}
            onClick={onToggleSpellcheck}
          >
            <span className="relative">
              <SpellCheck className="h-4 w-4" />
              <span
                aria-hidden="true"
                className={cn(
                  "absolute -right-0.5 -top-0.5 h-1.5 w-1.5 rounded-full",
                  spellcheckEnabled ? spellDot : "bg-slate-400",
                )}
              />
            </span>
          </ToolbarButton>
          <ToolbarButton label="Nepali dictionary" onClick={onOpenDictionary}>
            <BookOpen className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarButton label="Page setup" onClick={onOpenPageSetup}>
            <Settings2 className="h-4 w-4" />
          </ToolbarButton>
        </div>
      </div>

      {state.inTable ? (
        <div className="no-scrollbar flex items-center gap-1 overflow-x-auto border-t border-border bg-muted/40 px-2 py-1">
          <span className="mr-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            Table
          </span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => editor.chain().focus().addRowBefore().run()}
          >
            <ArrowUp className="h-3.5 w-3.5" /> Row above
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => editor.chain().focus().addRowAfter().run()}
          >
            <ArrowDown className="h-3.5 w-3.5" /> Row below
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => editor.chain().focus().addColumnBefore().run()}
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Column left
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => editor.chain().focus().addColumnAfter().run()}
          >
            <ArrowRight className="h-3.5 w-3.5" /> Column right
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => editor.chain().focus().mergeCells().run()}
          >
            Merge
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => editor.chain().focus().splitCell().run()}
          >
            Split
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => editor.chain().focus().toggleHeaderRow().run()}
          >
            Header
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => editor.chain().focus().deleteRow().run()}
          >
            <Trash2 className="h-3.5 w-3.5" /> Row
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => editor.chain().focus().deleteColumn().run()}
          >
            <Trash2 className="h-3.5 w-3.5" /> Column
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="text-destructive"
            onClick={() => editor.chain().focus().deleteTable().run()}
          >
            <Trash2 className="h-3.5 w-3.5" /> Table
          </Button>
        </div>
      ) : null}

      {state.image ? <ImageControls editor={editor} attrs={state.image} /> : null}
    </div>
  );
}
