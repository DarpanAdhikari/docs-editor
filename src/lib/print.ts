import { documentCssVariables, type PageSettings, pagePrintCss } from "./document";

const PRINT_PAGE_STYLE_ID = "mero-print-page-style";

function ensurePageStyle(pageSettings: PageSettings): void {
  let style = document.getElementById(PRINT_PAGE_STYLE_ID);
  if (!style) {
    style = document.createElement("style");
    style.id = PRINT_PAGE_STYLE_ID;
    document.head.appendChild(style);
  }
  style.textContent = pagePrintCss(pageSettings);
}

function waitForImages(root: HTMLElement): Promise<void> {
  const images = Array.from(root.querySelectorAll("img"));
  if (images.length === 0) return Promise.resolve();
  return Promise.all(
    images.map(
      (image) =>
        new Promise<void>((resolve) => {
          if (image.complete) {
            resolve();
            return;
          }
          let settled = false;
          const done = () => {
            if (settled) return;
            settled = true;
            resolve();
          };
          image.addEventListener("load", done, { once: true });
          image.addEventListener("error", done, { once: true });
          window.setTimeout(done, 8000);
        }),
    ),
  ).then(() => undefined);
}

export interface PrintDocumentOptions {
  title: string;
  html: string;
  pageSettings: PageSettings;
}

/**
 * Print only the document content using the same styles as the editor.
 * The print root is inserted just for the duration of the print dialog.
 */
export async function printDocument(options: PrintDocumentOptions): Promise<void> {
  const { title, html, pageSettings } = options;
  ensurePageStyle(pageSettings);

  for (const oldRoot of document.querySelectorAll(".print-root")) oldRoot.remove();

  const root = document.createElement("div");
  root.className = "print-root";
  const article = document.createElement("article");
  article.className = "tiptap";
  const variables = documentCssVariables(pageSettings);
  for (const [name, value] of Object.entries(variables)) {
    article.style.setProperty(name, value);
  }
  article.style.backgroundColor = pageSettings.background;
  article.innerHTML = html;
  root.appendChild(article);
  document.body.appendChild(root);

  await waitForImages(root);

  const previousTitle = document.title;
  document.title = title || "Document";
  let cleanedUp = false;
  const cleanup = () => {
    if (cleanedUp) return;
    cleanedUp = true;
    root.remove();
    document.title = previousTitle;
    window.removeEventListener("afterprint", cleanup);
  };
  window.addEventListener("afterprint", cleanup);
  window.print();
  // Some browsers do not fire afterprint reliably; remove the node once the
  // (blocking) print call returns.
  window.setTimeout(cleanup, 500);
}
