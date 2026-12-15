# Mero Document

A modern, private, offline-first document editor for the web. Mero Document runs entirely in the
browser: documents are stored locally in IndexedDB, the app installs as a PWA, and Nepali spell
checking works without a server.

The original edition is preserved in [`legacy/`](./legacy) for reference and asset provenance.

## Features

- **Rich editing** with TipTap/ProseMirror: headings, lists, task lists, tables, links, images,
  highlights, colours, fonts, alignment, indentation and more.
- **Document library** with automatic saving, unlimited local documents, duplicate/delete, import
  and printing.
- **Offline PWA** with update prompts and cached fonts, editor assets and Nepali dictionary.
- **Nepali spell check** backed by a compact ~113k-word dictionary. Click a flagged word to see
  suggestions, replace it, or add it to a personal dictionary.
- **Nepali dictionary lookup** with meanings loaded on demand and sharded for fast startup.
- **Templates** for letters, reports, resumes, meeting notes, invitations and more.
- **Charts and drawings** that can be inserted into a document and edited later by double-clicking.
- **Voice typing** using the browser Speech Recognition API (Chrome/Edge), including Nepali.
- **Find and replace**, a live outline, document statistics, focus mode and dark mode.
- **Exports**: print/PDF, standalone HTML, Word-compatible `.doc`, Markdown, plain text and a
  `.mydoc` JSON backup.
- **Nepali typography** and bundled Devanagari fonts (Noto Sans/Serif Devanagari).

## Tech stack

- [Vite 8](https://vite.dev) + React 19 + TypeScript
- [TipTap 3](https://tiptap.dev) / ProseMirror
- [Tailwind CSS 4](https://tailwindcss.com) with Radix UI primitives
- [IndexedDB](https://developer.mozilla.org/docs/Web/API/IndexedDB_API) via `idb`
- [Vitest](https://vitest.dev) and [Playwright](https://playwright.dev)
- [vite-plugin-pwa](https://vite-pwa-org.netlify.app) / Workbox

## Getting started

Requirements: Node.js 22+ and npm.

```bash
npm install
npm run dev
```

Open <http://localhost:5173>.

### Scripts

| Script                                | Purpose                                                 |
| ------------------------------------- | ------------------------------------------------------- |
| `npm run dev`                         | Start the development server                            |
| `npm run build`                       | Type-check and build for production into `dist/`        |
| `npm run preview`                     | Preview the production build                            |
| `npm run typecheck`                   | Run TypeScript without emitting                         |
| `npm run lint`                        | Run Biome checks                                        |
| `npm run lint:fix` / `npm run format` | Apply safe Biome fixes / formatting                     |
| `npm test`                            | Run Vitest unit tests                                   |
| `npm run test:e2e`                    | Run Playwright smoke tests                              |
| `npm run build:dictionary`            | Regenerate the Nepali dictionary from the legacy source |

### End-to-end tests

Playwright needs a Chromium download once:

```bash
npx playwright install chromium
npm run test:e2e
```

The Playwright config starts `npm run dev` automatically and reuses an existing server if one is
already running on port 5173.

## Deployment

The app is a static site. Build with `VITE_BASE_PATH` set to the path it will be served from:

```bash
# User/organisation page or custom domain served from the root
VITE_BASE_PATH=/ npm run build

# Project page served from https://<user>.github.io/<repo>/
VITE_BASE_PATH=/<repo>/ npm run build
```

The included workflow at `.github/workflows/deploy.yml` builds and publishes the site to GitHub
Pages on every push to `main`. In the repository settings, set **Pages → Build and deployment →
Source** to **GitHub Actions**. The workflow derives the base path from the repository name; a
repository named `<user>.github.io` is served from the root automatically.

## Data and privacy

- Documents live in the browser's IndexedDB database `mero-document`. Nothing is uploaded.
- Preferences (`mero.preferences`), theme (`mero.theme`), the active document id
  (`mero.activeDocument`) and personal dictionary words (`mero.personalWords`) are stored in
  `localStorage`.
- Clearing site data removes all documents. Use **Export → Mero backup (.mydoc)** to keep a
  portable copy, and import it on another device.
- The service worker caches the app shell and dictionary assets. Dictionary lookups are local once
  the assets are cached; the first lookup requires a connection.

## Nepali dictionary

The dictionary is generated from the legacy `legacy/assets/js/data.json` source by
`scripts/build-dictionary.mjs` and committed under `public/dictionary/`:

- `words.txt.gz` — one headword per line for spell checking (~113k words).
- `meanings/<hex>.json.gz` — meanings sharded by the first code point.
- `meta.json` — shard index and counts.

A Web Worker loads and decompresses these files with `DecompressionStream`; the decompression
helper also tolerates servers that apply `Content-Encoding: gzip` themselves. To rebuild after
changing the source dictionary:

```bash
npm run build:dictionary
```

## Project structure

```text
src/
  App.tsx                 application shell and document lifecycle
  components/             toolbar, sidebar, dialogs, status bar, UI primitives
  editor/                 TipTap extensions, commands, templates, outline, stats
  hooks/                  document library, preferences, theme, personal words
  lib/                    storage, import/export, charts, Nepali tools, printing
  worker/                 dictionary Web Worker
  styles/                 editable-document and print styles
public/
  dictionary/             generated dictionary assets
  icons/, images/         PWA icons and legacy artwork
legacy/                   original edition kept for reference
tests/
  unit/                   Vitest suites for pure helpers
  e2e/                    Playwright smoke tests
```

## Browser support

Mero Document targets current Chrome, Edge, Firefox and Safari. Voice typing depends on the Web
Speech API and currently works best in Chromium-based browsers. `DecompressionStream` is required
for the dictionary; unsupported browsers show a "spell check unavailable" message and the rest of
the editor keeps working.

## Fonts and assets

Bundled fonts are licensed under the SIL Open Font License; full licence texts are in
`public/licenses/`. The Mero Document name, logo and legacy dictionary content originate from the
original Mero Document project and remain the property of their respective authors.
