# Markdown Notes

[![CI](https://github.com/Dizzy1907/markdown-notes/actions/workflows/ci.yml/badge.svg)](https://github.com/Dizzy1907/markdown-notes/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

A fast, offline-capable notes app for the browser: write on the left, see it rendered on the right. Strict TypeScript, no framework, no backend.

**[Live demo](https://dizzy1907.github.io/markdown-notes/)**

![Markdown Notes, light theme](docs/screenshot-light.png)

## Features

- Live preview with GitHub-style markdown: tables, task lists, code highlighting
- Per-note format: Markdown, plain text, code (any language, highlighted), HTML (sanitized) or CSV (rendered as a table)
- Search, plus filtering by `#tags` written anywhere in a note
- Light and dark theme (follows the system by default)
- Formatting toolbar, word count and reading time
- Pin notes, tick task boxes right in the preview
- Paste or drop images into a note (downscaled to save space)
- Edit / Split / Preview views, focus mode, synced scrolling
- Download a note in its own format (`.md`, `.py`, `.csv`, ...); back up everything as `.json`, `.txt` or `.md`
- Import backups and text files (code, CSV, logs, config); each file gets the matching format
- Installable PWA that works offline

![Markdown Notes, dark theme](docs/screenshot-dark.png)

## Tech stack

TypeScript (strict), Vite, Vitest, ESLint + Prettier, GitHub Actions. Runtime libraries, bundled from npm: [marked](https://github.com/markedjs/marked), [DOMPurify](https://github.com/cure53/DOMPurify), [highlight.js](https://github.com/highlightjs/highlight.js).

## Architecture

Pure logic is unit-tested (`tests/`); the DOM layer is thin.

| Module                | Role                                                                                                                   |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `src/types.ts`        | Shared types (`Note`, `NoteType`, `Images`)                                                                            |
| `src/notes.ts`        | Note helpers: formats, titles, tags, filtering, task toggling                                                          |
| `src/formats.ts`      | CSV parsing, language and extension tables, Markdown conversion                                                        |
| `src/images.ts`       | Image reference expansion, unused-image detection, downscaling helpers                                                 |
| `src/importExport.ts` | Backup build/parse/merge, file-to-note import                                                                          |
| `src/storage.ts`      | localStorage keys, load/save with a safe key-value interface                                                           |
| `src/state.ts`        | Shared app state and DOM lookup                                                                                        |
| `src/render.ts`       | Sidebar list and preview rendering (sanitized)                                                                         |
| `src/editor.ts`       | Editor actions: new note, toolbar, images                                                                              |
| `src/ui.ts`           | Views, theme, shortcuts, focus mode                                                                                    |
| `src/files.ts`        | Download, import and backup flows                                                                                      |
| `src/main.ts`         | Entry point and service worker registration                                                                            |
| `public/sw.js`        | Offline service worker; the precache list is injected at build time by the `precacheList()` plugin in `vite.config.ts` |

## Getting started

Requires Node 22.

```sh
npm install
npm run dev      # dev server
npm run check    # typecheck + lint + tests
npm run build    # production build in dist/
```

Also: `npm test`, `npm run lint`, `npm run typecheck`, `npm run format`, `npm run preview`.

## Shortcuts

| Key             | Action                                             |
| --------------- | -------------------------------------------------- |
| Ctrl+B / Ctrl+I | Bold / italic                                      |
| Ctrl+K          | Search notes (Enter opens first match, Esc clears) |
| Alt+N           | New note                                           |
| Ctrl+.          | Focus mode (hide sidebar)                          |

## Privacy

Notes live only in your browser's localStorage. Notes are stored only in your browser; there is no server.

## History

The `v1-single-file` tag holds the original single-`index.html` version, before the TypeScript + Vite port ([design spec](docs/superpowers/specs/2026-12-06-typescript-vite-port-design.md)).

## License

[MIT](LICENSE)
