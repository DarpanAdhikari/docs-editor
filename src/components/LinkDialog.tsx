import type { Editor } from "@tiptap/core";
import { Link as LinkIcon, Mail, Phone, Unlink } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { normalizeLinkUrl } from "@/lib/sanitize";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";
import { Modal, ModalFooter } from "./ui/dialog";

type LinkKind = "web" | "email" | "phone";

const KIND_OPTIONS: Array<{
  value: LinkKind;
  label: string;
  icon: typeof LinkIcon;
  placeholder: string;
}> = [
  { value: "web", label: "Web", icon: LinkIcon, placeholder: "https://example.com" },
  { value: "email", label: "Email", icon: Mail, placeholder: "name@example.com" },
  { value: "phone", label: "Phone", icon: Phone, placeholder: "+977 98-0000-0000" },
];

function detectKind(href: string): LinkKind {
  if (href.startsWith("mailto:")) return "email";
  if (href.startsWith("tel:")) return "phone";
  return "web";
}

export function LinkDialog({
  open,
  onOpenChange,
  editor,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editor: Editor;
}) {
  const [url, setUrl] = useState("");
  const [kind, setKind] = useState<LinkKind>("web");
  const [error, setError] = useState<string | null>(null);
  const [selectedText, setSelectedText] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const attrs = editor.getAttributes("link") as { href?: string };
    const href = attrs.href ?? "";
    const { from, to } = editor.state.selection;
    setUrl(href.replace(/^(mailto:|tel:)/, ""));
    setKind(detectKind(href));
    setSelectedText(editor.state.doc.textBetween(from, to, " "));
    setError(null);
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    }, 40);
    return () => window.clearTimeout(timer);
  }, [open, editor]);

  const handleSubmit = () => {
    const raw = url.trim();
    if (!raw) {
      setError("Enter a link address first.");
      return;
    }
    let target = raw;
    if (kind === "email") target = `mailto:${raw.replace(/^mailto:/i, "")}`;
    else if (kind === "phone") target = `tel:${raw.replace(/^tel:/i, "")}`;
    const normalized = normalizeLinkUrl(target);
    if (!normalized) {
      setError("That does not look like a valid link.");
      return;
    }
    const hasSelection = !editor.state.selection.empty || selectedText.length > 0;
    const chain = editor.chain().focus();
    if (editor.isActive("link")) {
      chain.extendMarkRange("link").setLink({ href: normalized }).run();
    } else if (hasSelection) {
      chain.setLink({ href: normalized }).run();
    } else {
      chain
        .insertContent({
          type: "text",
          text:
            normalized.startsWith("mailto:") || normalized.startsWith("tel:")
              ? normalized.split(":").slice(1).join(":")
              : normalized,
          marks: [{ type: "link", attrs: { href: normalized } }],
        })
        .run();
    }
    onOpenChange(false);
  };

  const removeLink = () => {
    editor.chain().focus().extendMarkRange("link").unsetLink().run();
    onOpenChange(false);
  };

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={editor.isActive("link") ? "Edit link" : "Insert link"}
      description={
        selectedText
          ? `Link applied to “${selectedText.slice(0, 80)}${selectedText.length > 80 ? "…" : ""}”.`
          : "With no text selected, the address itself is inserted as a link."
      }
      size="sm"
    >
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          handleSubmit();
        }}
      >
        <div className="inline-flex rounded-lg bg-muted p-1">
          {KIND_OPTIONS.map((option) => {
            const Icon = option.icon;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => setKind(option.value)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                  kind === option.value
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
                aria-pressed={kind === option.value}
              >
                <Icon className="h-3.5 w-3.5" />
                {option.label}
              </button>
            );
          })}
        </div>
        <div className="space-y-1.5">
          <label htmlFor="link-url-input" className="text-sm font-medium">
            Address
          </label>
          <input
            id="link-url-input"
            ref={inputRef}
            type={kind === "email" ? "email" : kind === "phone" ? "tel" : "url"}
            value={url}
            onChange={(event) => {
              setUrl(event.target.value);
              setError(null);
            }}
            placeholder={KIND_OPTIONS.find((option) => option.value === kind)?.placeholder}
            className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
          />
          {error ? <p className="text-xs text-destructive">{error}</p> : null}
        </div>
        <ModalFooter className="mt-1">
          {editor.isActive("link") ? (
            <Button type="button" variant="ghost" onClick={removeLink} className="sm:mr-auto">
              <Unlink className="h-4 w-4" /> Remove link
            </Button>
          ) : null}
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit">{editor.isActive("link") ? "Update link" : "Insert link"}</Button>
        </ModalFooter>
      </form>
    </Modal>
  );
}
