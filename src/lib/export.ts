import type { Editor } from "@tiptap/core";
import documentCss from "@/styles/document.css?raw";
import {
  DOC_FORMAT,
  DOC_VERSION,
  type DocumentRecord,
  documentCssVariables,
  type MeroDocumentFile,
  type PageSettings,
  pageDimensions,
  pagePrintCss,
} from "./document";

const GOOGLE_FONTS_URL =
  "https://fonts.googleapis.com/css2?family=Caveat:wght@400;700&family=Inter:wght@400;600;700&family=Lora:ital,wght@0,400;0,700;1,400&family=Noto+Sans+Devanagari:wght@400;600;700&family=Noto+Serif+Devanagari:wght@400;700&family=Oswald:wght@400;600&family=Playfair+Display:ital,wght@0,400;0,700;1,400&family=Roboto+Mono&display=swap";

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

export interface StandaloneDocumentOptions {
  title: string;
  contentHtml: string;
  pageSettings: PageSettings;
}

function styleVariables(pageSettings: PageSettings): string {
  const variables = documentCssVariables(pageSettings);
  return Object.entries(variables)
    .map(([name, value]) => `${name}:${value}`)
    .join(";");
}

/**
 * A complete, standalone HTML document (used by the HTML and Word exports and
 * by the "view HTML" dialog). The content stylesheet is the same one the
 * editor uses, so the exported document looks like what the user sees.
 */
export function buildStandaloneHtml(options: StandaloneDocumentOptions): string {
  const { title, contentHtml, pageSettings } = options;
  const { widthMm, heightMm } = pageDimensions(pageSettings);
  const css = `${documentCss}

  @page { size: ${widthMm}mm ${heightMm}mm; margin: ${pageSettings.marginMm}mm; }

  html { background: #e5e7eb; }
  body {
    background: #e5e7eb;
    margin: 0;
    padding: 32px 16px;
  }
  .page {
    background: ${pageSettings.background};
    box-sizing: border-box;
    box-shadow: 0 12px 36px rgba(15, 23, 42, 0.14);
    margin: 0 auto;
    max-width: 100%;
    min-height: ${heightMm}mm;
    padding: ${pageSettings.marginMm}mm;
    width: ${widthMm}mm;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  @media (max-width: 720px) {
    body { padding: 0; }
    .page { box-shadow: none; min-height: 0; padding: 20px; width: auto; }
  }
  @media print {
    html, body { background: #fff; margin: 0; padding: 0; }
    .page { box-shadow: none; margin: 0; max-width: none; min-height: 0; padding: 0; width: auto; }
  }
  `;

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="${GOOGLE_FONTS_URL}">
<style>${css}</style>
</head>
<body>
<article class="page">
<div class="tiptap" style="${styleVariables(pageSettings)}">${contentHtml}</div>
</article>
</body>
</html>`;
}

export function buildWordDocument(options: StandaloneDocumentOptions): string {
  const html = buildStandaloneHtml(options);
  const wordConfig = `<xml><w:WordDocument><w:View>Print</w:View><w:Zoom>100</w:Zoom></w:WordDocument></xml>`;
  return html.replace("<head>", `<head>\n<!--[if gte mso 9]>${wordConfig}<![endif]-->`);
}

export function buildMeroFile(record: DocumentRecord): MeroDocumentFile {
  return {
    format: DOC_FORMAT,
    version: DOC_VERSION,
    title: record.title,
    content: record.content,
    pageSettings: record.pageSettings,
    exportedAt: new Date().toISOString(),
  };
}

export function getMarkdown(editor: Editor): string {
  return editor.getMarkdown();
}

export function getPrintStyle(pageSettings: PageSettings): string {
  return pagePrintCss(pageSettings);
}

/**
 * Render the current sheet (including its page padding and background) to a
 * PNG blob. html2canvas is loaded on demand so it stays out of the main bundle.
 */
export async function renderElementAsPng(
  element: HTMLElement,
  options: { background?: string } = {},
): Promise<Blob> {
  const { default: html2canvas } = await import("html2canvas-pro");
  const scale = element.scrollHeight > 6000 ? 1 : 2;
  const canvas = await html2canvas(element, {
    backgroundColor: options.background ?? null,
    scale,
    useCORS: true,
    logging: false,
    windowWidth: element.scrollWidth,
    windowHeight: element.scrollHeight,
  });
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("The image could not be generated."));
    }, "image/png");
  });
}
