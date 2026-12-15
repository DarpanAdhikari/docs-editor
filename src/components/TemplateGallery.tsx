import { ArrowRight, LayoutTemplate, Sparkles } from "lucide-react";
import { useMemo, useState } from "react";
import { DOCUMENT_TEMPLATES, type DocumentTemplate, TEMPLATE_CATEGORIES } from "@/editor/templates";
import { cn } from "@/lib/utils";
import { Modal } from "./ui/dialog";

function TemplatePreview({ template }: { template: DocumentTemplate }) {
  return (
    <div className="relative flex h-[270px] items-start justify-center overflow-hidden rounded-lg border border-border bg-slate-100 dark:bg-slate-800">
      <div
        aria-hidden="true"
        inert
        className="pointer-events-none shrink-0 select-none"
        style={{ width: 238, height: 270, overflow: "hidden" }}
      >
        <div
          className="tiptap"
          style={{
            width: 794,
            minHeight: 1123,
            padding: 72,
            background: "#ffffff",
            zoom: 0.3,
            boxSizing: "border-box",
            fontSize: 16,
            lineHeight: 1.6,
            color: "#1e293b",
          }}
          // Template HTML is trusted, authored in src/editor/templates.ts.
          // biome-ignore lint/security/noDangerouslySetInnerHtml: static first-party templates
          dangerouslySetInnerHTML={{ __html: template.html }}
        />
      </div>
    </div>
  );
}

export function TemplateGallery({
  open,
  onOpenChange,
  onUseTemplate,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUseTemplate: (template: DocumentTemplate) => void;
}) {
  const [category, setCategory] = useState("All");
  const templates = useMemo(
    () =>
      category === "All"
        ? DOCUMENT_TEMPLATES
        : DOCUMENT_TEMPLATES.filter((template) => template.category === category),
    [category],
  );

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={
        <span className="inline-flex items-center gap-2">
          <LayoutTemplate className="h-4 w-4 text-primary" />
          Document templates
        </span>
      }
      description="Start from a thoughtfully designed layout. The current document is saved automatically."
      size="xl"
      bodyClassName="px-5 py-4"
    >
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {TEMPLATE_CATEGORIES.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setCategory(item)}
            className={cn(
              "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
              category === item
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-muted-foreground hover:bg-accent hover:text-foreground",
            )}
            aria-pressed={category === item}
          >
            {item}
          </button>
        ))}
        <span className="ml-auto hidden items-center gap-1 text-xs text-muted-foreground sm:inline-flex">
          <Sparkles className="h-3.5 w-3.5" />
          {templates.length} {templates.length === 1 ? "template" : "templates"}
        </span>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {templates.map((template) => (
          <button
            key={template.id}
            type="button"
            onClick={() => {
              onUseTemplate(template);
              onOpenChange(false);
            }}
            className="group flex flex-col gap-3 rounded-xl border border-border bg-card p-3 text-left transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            <TemplatePreview template={template} />
            <span className="flex items-start gap-2 px-0.5">
              <span
                className="mt-0.5 h-2 w-2 shrink-0 rounded-full"
                style={{ backgroundColor: template.accent }}
              />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1 text-sm font-semibold text-foreground">
                  {template.name}
                  <ArrowRight className="h-3.5 w-3.5 -translate-x-1 opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100" />
                </span>
                <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
                  {template.description}
                </span>
              </span>
            </span>
          </button>
        ))}
      </div>
    </Modal>
  );
}
