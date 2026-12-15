import { isMacPlatform } from "@/lib/utils";
import { Modal } from "./ui/dialog";
import { Kbd } from "./ui/tooltip";

const GROUPS: Array<{ title: string; shortcuts: Array<{ label: string; keys: string[] }> }> = [
  {
    title: "Text formatting",
    shortcuts: [
      { label: "Bold", keys: ["Mod", "B"] },
      { label: "Italic", keys: ["Mod", "I"] },
      { label: "Underline", keys: ["Mod", "U"] },
      { label: "Strikethrough", keys: ["Mod", "Shift", "S"] },
      { label: "Link", keys: ["Mod", "K"] },
      { label: "Clear formatting", keys: ["Mod", "\\"] },
    ],
  },
  {
    title: "Blocks",
    shortcuts: [
      { label: "Heading 1", keys: ["Mod", "Alt", "1"] },
      { label: "Heading 2", keys: ["Mod", "Alt", "2"] },
      { label: "Heading 3", keys: ["Mod", "Alt", "3"] },
      { label: "Bullet list", keys: ["Mod", "Shift", "8"] },
      { label: "Numbered list", keys: ["Mod", "Shift", "7"] },
      { label: "Blockquote", keys: ["Mod", "Shift", "B"] },
      { label: "Horizontal rule", keys: ["Mod", "Alt", "H"] },
    ],
  },
  {
    title: "Editor",
    shortcuts: [
      { label: "Undo", keys: ["Mod", "Z"] },
      { label: "Redo", keys: ["Mod", "Shift", "Z"] },
      { label: "Find and replace", keys: ["Mod", "F"] },
      { label: "Save now", keys: ["Mod", "S"] },
      { label: "Print / Save as PDF", keys: ["Mod", "P"] },
      { label: "Close dialog or search", keys: ["Esc"] },
      { label: "Focus mode", keys: ["Mod", "Shift", "F"] },
    ],
  },
];

export function ShortcutsDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const isMac = isMacPlatform();
  const keyLabel = (key: string) => {
    if (key === "Mod") return isMac ? "⌘" : "Ctrl";
    if (key === "Alt") return isMac ? "⌥" : "Alt";
    if (key === "Shift") return isMac ? "⇧" : "Shift";
    if (key === "Esc") return "Esc";
    return key;
  };

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Keyboard shortcuts"
      description="Work faster without leaving the keyboard."
      size="lg"
    >
      <div className="grid gap-7 sm:grid-cols-2">
        {GROUPS.map((group) => (
          <section key={group.title} className="min-w-0">
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {group.title}
            </h3>
            <ul className="space-y-2">
              {group.shortcuts.map((shortcut) => (
                <li
                  key={shortcut.label}
                  className="flex items-center justify-between gap-3 text-sm"
                >
                  <span className="text-foreground">{shortcut.label}</span>
                  <span className="flex shrink-0 items-center gap-1">
                    {shortcut.keys.map((key) => (
                      <Kbd key={key}>{keyLabel(key)}</Kbd>
                    ))}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <p className="mt-6 rounded-lg border border-border bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
        Tip: select a misspelled Nepali word to see suggestions, and use the ••• menu for templates,
        import, voice typing, and the Nepali dictionary.
      </p>
    </Modal>
  );
}
