import type { Editor } from "@tiptap/core";
import { Eraser, Loader2, Pencil, Redo2, RotateCcw, Undo2 } from "lucide-react";
import {
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { toast } from "sonner";
import {
  insertImages,
  type SavedSelection,
  saveSelection,
  updateImageNodeAt,
} from "@/editor/commands";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";
import { Modal, ModalFooter } from "./ui/dialog";

const CANVAS_WIDTH = 900;
const CANVAS_HEIGHT = 500;
const HISTORY_LIMIT = 40;
const PEN_COLORS = ["#0f172a", "#dc2626", "#2563eb", "#16a34a", "#ea580c", "#7c3aed"];

type Tool = "pen" | "eraser";

export function DrawingDialog({
  open,
  onOpenChange,
  editor,
  editPosition = null,
  initialSrc = null,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editor: Editor;
  editPosition?: number | null;
  initialSrc?: string | null;
}) {
  const editing = editPosition !== null;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const contextRef = useRef<CanvasRenderingContext2D | null>(null);
  const drawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const historyRef = useRef<string[]>([]);
  const redoRef = useRef<string[]>([]);
  const selectionRef = useRef<SavedSelection | null>(null);

  const [tool, setTool] = useState<Tool>("pen");
  const [color, setColor] = useState(PEN_COLORS[0]);
  const [thickness, setThickness] = useState(3);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [canvasElement, setCanvasElement] = useState<HTMLCanvasElement | null>(null);

  // Radix mounts dialog content through a portal after the first render, so a
  // plain ref effect can run before the canvas exists. A callback ref keeps the
  // effect in sync with the actual canvas mount/unmount.
  const attachCanvas = useCallback((node: HTMLCanvasElement | null) => {
    canvasRef.current = node;
    setCanvasElement(node);
  }, []);

  useEffect(() => {
    if (!open) return;
    const canvas = canvasElement;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    contextRef.current = context;
    historyRef.current = [];
    redoRef.current = [];
    setTool("pen");
    setColor(PEN_COLORS[0]);
    setThickness(3);
    setCanUndo(false);
    setCanRedo(false);
    setSaving(false);
    setReady(!initialSrc);
    selectionRef.current = saveSelection(editor);

    context.save();
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.globalCompositeOperation = "source-over";
    context.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    context.restore();

    if (!initialSrc) return;
    let cancelled = false;
    const image = new Image();
    image.onload = () => {
      if (cancelled) return;
      const ctx = contextRef.current;
      if (!ctx) return;
      const scale = Math.min(
        CANVAS_WIDTH / image.naturalWidth,
        CANVAS_HEIGHT / image.naturalHeight,
      );
      const width = image.naturalWidth * scale;
      const height = image.naturalHeight * scale;
      ctx.save();
      ctx.globalCompositeOperation = "source-over";
      ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      ctx.drawImage(image, (CANVAS_WIDTH - width) / 2, (CANVAS_HEIGHT - height) / 2, width, height);
      ctx.restore();
      setReady(true);
    };
    image.onerror = () => {
      if (cancelled) return;
      setReady(true);
      toast.error("The existing drawing could not be loaded.");
    };
    image.src = initialSrc;
    return () => {
      cancelled = true;
    };
  }, [open, initialSrc, editor, canvasElement]);

  const pointFromEvent = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const canvas = event.currentTarget;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * CANVAS_WIDTH,
      y: ((event.clientY - rect.top) / rect.height) * CANVAS_HEIGHT,
    };
  };

  const configureStroke = () => {
    const context = contextRef.current;
    if (!context) return;
    context.globalCompositeOperation = tool === "eraser" ? "destination-out" : "source-over";
    context.strokeStyle = color;
    context.fillStyle = color;
    context.lineWidth = tool === "eraser" ? Math.max(12, thickness * 3) : thickness;
    context.lineCap = "round";
    context.lineJoin = "round";
  };

  const pushHistory = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    historyRef.current.push(canvas.toDataURL("image/png"));
    if (historyRef.current.length > HISTORY_LIMIT) historyRef.current.shift();
    redoRef.current = [];
    setCanUndo(historyRef.current.length > 0);
    setCanRedo(false);
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!ready) return;
    event.preventDefault();
    const context = contextRef.current;
    if (!context) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    pushHistory();
    drawingRef.current = true;
    configureStroke();
    const point = pointFromEvent(event);
    lastPointRef.current = point;
    context.beginPath();
    context.arc(point.x, point.y, context.lineWidth / 2, 0, Math.PI * 2);
    context.fill();
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const context = contextRef.current;
    const last = lastPointRef.current;
    if (!context || !last) return;
    const point = pointFromEvent(event);
    context.beginPath();
    context.moveTo(last.x, last.y);
    context.lineTo(point.x, point.y);
    context.stroke();
    lastPointRef.current = point;
  };

  const finishStroke = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    lastPointRef.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    const context = contextRef.current;
    if (context) context.globalCompositeOperation = "source-over";
  };

  const restoreSnapshot = (dataUrl: string) =>
    new Promise<void>((resolve) => {
      const image = new Image();
      image.onload = () => {
        const context = contextRef.current;
        if (context) {
          context.save();
          context.globalCompositeOperation = "source-over";
          context.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
          context.drawImage(image, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
          context.restore();
        }
        resolve();
      };
      image.onerror = () => resolve();
      image.src = dataUrl;
    });

  const handleUndo = async () => {
    const canvas = canvasRef.current;
    const previous = historyRef.current.pop();
    if (!canvas || previous === undefined) return;
    redoRef.current.push(canvas.toDataURL("image/png"));
    await restoreSnapshot(previous);
    setCanUndo(historyRef.current.length > 0);
    setCanRedo(true);
  };

  const handleRedo = async () => {
    const canvas = canvasRef.current;
    const next = redoRef.current.pop();
    if (!canvas || next === undefined) return;
    historyRef.current.push(canvas.toDataURL("image/png"));
    await restoreSnapshot(next);
    setCanUndo(true);
    setCanRedo(redoRef.current.length > 0);
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    const context = contextRef.current;
    if (!canvas || !context) return;
    pushHistory();
    context.save();
    context.globalCompositeOperation = "source-over";
    context.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    context.restore();
  };

  const handleSave = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setSaving(true);
    try {
      const dataUrl = canvas.toDataURL("image/png");
      if (editing && editPosition !== null) {
        const updated = updateImageNodeAt(editor, editPosition, {
          src: dataUrl,
          drawing: true,
          chart: null,
        });
        if (!updated) throw new Error("The drawing could not be found. Try selecting it again.");
        editor.commands.focus();
      } else {
        insertImages(
          editor,
          [
            {
              src: dataUrl,
              alt: "Drawing",
              width: CANVAS_WIDTH,
              height: CANVAS_HEIGHT,
              drawing: true,
              align: "center",
            },
          ],
          selectionRef.current ?? undefined,
        );
      }
      toast.success(editing ? "Drawing updated" : "Drawing inserted");
      onOpenChange(false);
    } catch (error) {
      toast.error("Could not save the drawing", {
        description: error instanceof Error ? error.message : undefined,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={editing ? "Edit drawing" : "Draw a sketch"}
      description="Draw with a mouse, trackpad or touch screen. Transparent background, saved inside the document."
      size="lg"
    >
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-muted/40 p-2">
        <div className="inline-flex rounded-lg bg-background p-0.5 shadow-sm">
          <button
            type="button"
            onClick={() => setTool("pen")}
            aria-pressed={tool === "pen"}
            aria-label="Pen"
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors",
              tool === "pen"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Pencil className="h-3.5 w-3.5" /> Pen
          </button>
          <button
            type="button"
            onClick={() => setTool("eraser")}
            aria-pressed={tool === "eraser"}
            aria-label="Eraser"
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors",
              tool === "eraser"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Eraser className="h-3.5 w-3.5" /> Eraser
          </button>
        </div>

        <span className="mx-0.5 h-6 w-px bg-border" aria-hidden="true" />

        <div className="flex items-center gap-1.5">
          {PEN_COLORS.map((swatch) => (
            <button
              key={swatch}
              type="button"
              onClick={() => {
                setColor(swatch);
                setTool("pen");
              }}
              aria-label={`Use colour ${swatch}`}
              aria-pressed={color === swatch && tool === "pen"}
              className={cn(
                "h-6 w-6 rounded-full border border-black/10 transition-transform hover:scale-110",
                color === swatch && tool === "pen"
                  ? "ring-2 ring-primary ring-offset-2 ring-offset-background"
                  : "",
              )}
              style={{ backgroundColor: swatch }}
            />
          ))}
          <input
            type="color"
            value={color}
            onChange={(event) => {
              setColor(event.target.value);
              setTool("pen");
            }}
            aria-label="Custom pen colour"
            className="h-7 w-7"
          />
        </div>

        <label className="ml-1 flex items-center gap-2 text-xs text-muted-foreground">
          Size
          <input
            type="range"
            min={1}
            max={24}
            value={thickness}
            onChange={(event) => setThickness(Number(event.target.value))}
            className="h-1.5 w-20 accent-[var(--primary)]"
            aria-label="Brush size"
          />
          <span className="w-5 text-right tabular-nums text-foreground">{thickness}</span>
        </label>

        <div className="ml-auto flex items-center gap-0.5">
          <button
            type="button"
            onClick={() => void handleUndo()}
            disabled={!canUndo}
            aria-label="Undo stroke"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:pointer-events-none disabled:opacity-30"
          >
            <Undo2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => void handleRedo()}
            disabled={!canRedo}
            aria-label="Redo stroke"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:pointer-events-none disabled:opacity-30"
          >
            <Redo2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleClear}
            aria-label="Clear canvas"
            className="inline-flex h-8 items-center gap-1 rounded-md px-2 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Clear
          </button>
        </div>
      </div>

      <div className="relative mt-3 overflow-hidden rounded-xl border border-border bg-white">
        <canvas
          ref={attachCanvas}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          className="block h-auto w-full touch-none"
          style={{ cursor: tool === "eraser" ? "cell" : "crosshair" }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishStroke}
          onPointerCancel={finishStroke}
        />
        {!ready ? (
          <div className="absolute inset-0 flex items-center justify-center bg-white/70">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ) : null}
      </div>

      <ModalFooter>
        <Button
          type="button"
          variant="outline"
          onClick={() => onOpenChange(false)}
          disabled={saving}
        >
          Cancel
        </Button>
        <Button type="button" onClick={handleSave} disabled={saving || !ready}>
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {editing ? "Update drawing" : "Insert drawing"}
        </Button>
      </ModalFooter>
    </Modal>
  );
}
