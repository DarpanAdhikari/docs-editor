import type { Editor } from "@tiptap/core";
import { ImagePlus, Link2, Loader2, Upload } from "lucide-react";
import { type ChangeEvent, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { insertImages, type SavedSelection, saveSelection } from "@/editor/commands";
import { loadImageDimensions, prepareImageFile } from "@/lib/images";
import { isAllowedImageSrc } from "@/lib/sanitize";
import { Button } from "./ui/button";
import { Modal, ModalFooter } from "./ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";

function displaySize(width: number, height: number): { width: number; height: number } {
  const cappedWidth = Math.min(width, 800);
  return { width: cappedWidth, height: Math.round(height * (cappedWidth / width)) };
}

export function ImageDialog({
  open,
  onOpenChange,
  editor,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editor: Editor;
}) {
  const [tab, setTab] = useState("upload");
  const [url, setUrl] = useState("");
  const [alt, setAlt] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const selectionRef = useRef<SavedSelection | null>(null);

  useEffect(() => {
    if (!open) return;
    setTab("upload");
    setUrl("");
    setAlt("");
    setError(null);
    setBusy(false);
    selectionRef.current = saveSelection(editor);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }, [open, editor]);

  const insertPrepared = async (files: File[]) => {
    if (files.length === 0) return;
    setBusy(true);
    setError(null);
    try {
      const images = [];
      for (const file of files) {
        const prepared = await prepareImageFile(file);
        const size = displaySize(prepared.width, prepared.height);
        images.push({
          src: prepared.src,
          alt: alt.trim() || prepared.alt || "Image",
          width: size.width,
          height: size.height,
        });
      }
      insertImages(editor, images, selectionRef.current ?? undefined);
      toast.success(`Inserted ${images.length} ${images.length === 1 ? "image" : "images"}`);
      onOpenChange(false);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "That image could not be inserted.");
    } finally {
      setBusy(false);
    }
  };

  const handleFileInput = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    void insertPrepared(files);
  };

  const handleUrlInsert = async () => {
    let candidate = url.trim();
    if (!candidate) {
      setError("Paste an image address first.");
      return;
    }
    if (!/^(https?:\/\/|data:image\/)/i.test(candidate)) {
      candidate = `https://${candidate}`;
    }
    if (!isAllowedImageSrc(candidate)) {
      setError("Use an http(s) image address or a data:image URL.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const dimensions = await loadImageDimensions(candidate);
      const size = displaySize(dimensions.width, dimensions.height);
      insertImages(
        editor,
        [
          {
            src: candidate,
            alt: alt.trim() || "Image",
            width: size.width,
            height: size.height,
          },
        ],
        selectionRef.current ?? undefined,
      );
      toast.success("Image inserted");
      onOpenChange(false);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "That image could not be loaded.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Insert image"
      description="Add an image from your device or from a web address."
      size="md"
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        multiple
        hidden
        onChange={handleFileInput}
      />
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="upload">
            <Upload className="h-3.5 w-3.5" /> Upload
          </TabsTrigger>
          <TabsTrigger value="url">
            <Link2 className="h-3.5 w-3.5" /> From URL
          </TabsTrigger>
        </TabsList>

        <TabsContent value="upload" className="mt-4">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={busy}
            className="flex w-full flex-col items-center gap-2 rounded-xl border border-dashed border-border bg-muted/40 px-4 py-9 text-center transition-colors hover:border-primary/50 hover:bg-accent/50 disabled:pointer-events-none disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-primary/10 text-primary">
              {busy ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <ImagePlus className="h-5 w-5" />
              )}
            </span>
            <span className="text-sm font-medium text-foreground">
              {busy ? "Adding image…" : "Choose images from your device"}
            </span>
            <span className="text-xs text-muted-foreground">
              PNG, JPG, WebP or GIF · up to 30 MB each · large images are resized automatically
            </span>
          </button>
        </TabsContent>

        <TabsContent value="url" className="mt-4">
          <form
            className="space-y-1.5"
            onSubmit={(event) => {
              event.preventDefault();
              void handleUrlInsert();
            }}
          >
            <label htmlFor="image-url-input" className="text-sm font-medium">
              Image address
            </label>
            <input
              id="image-url-input"
              value={url}
              onChange={(event) => {
                setUrl(event.target.value);
                setError(null);
              }}
              placeholder="https://example.com/photo.jpg"
              className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25"
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
            />
          </form>
        </TabsContent>
      </Tabs>

      <div className="mt-4 space-y-1.5">
        <label htmlFor="image-alt-input" className="text-sm font-medium">
          Alt text <span className="font-normal text-muted-foreground">(optional)</span>
        </label>
        <input
          id="image-alt-input"
          value={alt}
          onChange={(event) => setAlt(event.target.value)}
          placeholder="Describe the image for accessibility"
          className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25"
        />
      </div>

      {error ? (
        <p
          className="mt-3 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs text-destructive"
          role="alert"
        >
          {error}
        </p>
      ) : null}

      <ModalFooter>
        <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>
          Cancel
        </Button>
        {tab === "upload" ? (
          <Button type="button" onClick={() => fileInputRef.current?.click()} disabled={busy}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            {busy ? "Adding…" : "Choose image"}
          </Button>
        ) : (
          <Button
            type="button"
            onClick={() => void handleUrlInsert()}
            disabled={busy || !url.trim()}
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {busy ? "Loading…" : "Insert image"}
          </Button>
        )}
      </ModalFooter>
    </Modal>
  );
}
