import DOMPurify, { type Config } from "dompurify";

const SANITIZE_CONFIG: Config = {
  USE_PROFILES: { html: true },
  ADD_ATTR: [
    "style",
    "data-type",
    "data-align",
    "data-chart",
    "data-drawing",
    "data-indent",
    "data-color",
    "data-checked",
    "data-placeholder",
    "data-resize-wrapper",
    "data-width",
    "data-height",
    "colspan",
    "rowspan",
  ],
  ADD_TAGS: ["label", "input", "colgroup", "col"],
  ADD_DATA_URI_TAGS: ["img"],
  FORBID_TAGS: [
    "script",
    "style",
    "iframe",
    "object",
    "embed",
    "form",
    "button",
    "textarea",
    "select",
    "option",
    "link",
    "meta",
    "base",
  ],
  FORBID_ATTR: ["srcset", "formaction", "srcdoc", "action"],
  ALLOW_UNKNOWN_PROTOCOLS: false,
};

/**
 * Sanitize untrusted HTML before it is parsed into the editor (paste, import,
 * legacy files). The ProseMirror schema adds a second layer of filtering.
 */
export function sanitizeHtml(html: string): string {
  return DOMPurify.sanitize(html, SANITIZE_CONFIG);
}

const LINK_PROTOCOLS = new Set(["http:", "https:", "mailto:", "tel:"]);

export function normalizeLinkUrl(input: string): string | null {
  const value = input.trim();
  if (!value) return null;
  if (/^(mailto:|tel:)/i.test(value)) {
    return value;
  }
  const candidate = /^[a-z][a-z0-9+.-]*:/i.test(value) ? value : `https://${value}`;
  try {
    const url = new URL(candidate);
    if (!LINK_PROTOCOLS.has(url.protocol)) return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function isAllowedLinkUri(uri: string | undefined): boolean {
  if (!uri) return false;
  const trimmed = uri.trim();
  if (trimmed.startsWith("#")) return true;
  try {
    const url = new URL(trimmed);
    return LINK_PROTOCOLS.has(url.protocol);
  } catch {
    return false;
  }
}

export function isAllowedImageSrc(src: string | undefined): boolean {
  if (!src) return false;
  const value = src.trim();
  if (/^https?:\/\//i.test(value)) return true;
  if (/^data:image\/(png|jpe?g|gif|webp|avif|svg\+xml);/i.test(value)) return true;
  return false;
}

export function isAllowedMediaSource(src: string): boolean {
  return isAllowedImageSrc(src);
}
