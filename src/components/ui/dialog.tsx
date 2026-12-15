import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  type ElementRef,
  forwardRef,
  type HTMLAttributes,
  type ReactNode,
} from "react";
import { cn } from "@/lib/utils";

export const Dialog = DialogPrimitive.Root;
export const DialogTitle = DialogPrimitive.Title;
export const DialogDescription = DialogPrimitive.Description;
export const DialogClose = DialogPrimitive.Close;

export const DialogContent = forwardRef<
  ElementRef<typeof DialogPrimitive.Content>,
  ComponentPropsWithoutRef<typeof DialogPrimitive.Content> & { showCloseButton?: boolean }
>(function DialogContent({ className, children, showCloseButton = true, ...props }, ref) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="mero-overlay fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-[2px] dark:bg-black/60" />
      <DialogPrimitive.Content
        ref={ref}
        className={cn(
          "mero-dialog fixed left-1/2 top-1/2 z-50 grid w-[calc(100vw-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 gap-4 rounded-2xl border border-border bg-card p-6 text-card-foreground shadow-2xl focus:outline-none",
          className,
        )}
        {...props}
      >
        {children}
        {showCloseButton ? (
          <DialogPrimitive.Close
            className="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 disabled:pointer-events-none"
            aria-label="Close dialog"
          >
            <X className="h-4 w-4" />
          </DialogPrimitive.Close>
        ) : null}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
});

const MODAL_SIZES = {
  sm: "max-w-sm",
  md: "max-w-lg",
  lg: "max-w-2xl",
  xl: "max-w-4xl",
  "2xl": "max-w-5xl",
} as const;

export interface ModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  size?: keyof typeof MODAL_SIZES;
  className?: string;
  bodyClassName?: string;
  headerActions?: ReactNode;
}

/**
 * Standard dialog with a title bar, description and a scrollable body.
 * All dialogs in the app use this so focus management and styling stay consistent.
 */
export function Modal({
  open,
  onOpenChange,
  title,
  description,
  children,
  size = "md",
  className,
  bodyClassName,
  headerActions,
}: ModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn(
          "flex max-h-[88dvh] flex-col gap-0 overflow-hidden p-0",
          MODAL_SIZES[size],
          className,
        )}
      >
        <header className="flex items-start gap-3 border-b border-border px-5 py-4 pr-14">
          <div className="min-w-0 flex-1">
            <DialogTitle className="text-base font-semibold leading-6 tracking-tight">
              {title}
            </DialogTitle>
            <DialogDescription
              className={description ? "mt-1 text-sm text-muted-foreground" : "sr-only"}
            >
              {description ?? (typeof title === "string" ? title : "Dialog")}
            </DialogDescription>
          </div>
          {headerActions ? (
            <div className="mt-0.5 flex items-center gap-1">{headerActions}</div>
          ) : null}
        </header>
        <div
          className={cn("thin-scrollbar min-h-0 flex-1 overflow-y-auto px-5 py-4", bodyClassName)}
        >
          {children}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function ModalFooter({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "mt-5 flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end",
        className,
      )}
      {...props}
    />
  );
}
