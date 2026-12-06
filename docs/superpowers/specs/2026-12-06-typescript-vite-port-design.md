# Markdown Notes: TypeScript + Vite port — design

## Intent

The app works and has plenty of features. It exists to be a **portfolio project on GitHub**. A recruiter or developer will spend about 30 seconds on it: README, live demo, a glance at the code. Today the code is one 500-line `index.html` with inline JS, no types, no tests, no tooling. That reads as "hobby script". Goal: make the same app read as "this person writes production-quality TypeScript".

## Current state (what exists)

Folder holds: `index.html` (all CSS + JS inline), `sw.js` (service worker, network-first cache), `manifest.json`, `icon.svg`, `icon-192.png`, `icon-512.png`, `README.md`, `.claude/launch.json` (local preview only, not for the repo).

Libraries load from jsDelivr CDN: `marked@12`, `dompurify@3`, `@highlightjs/cdn-assets@11` (common bundle + github / github-dark CSS).

Features (all must survive): notes in localStorage; per-note format (Markdown / plain text / code with language / HTML / CSV table); live preview, sanitized; search (Ctrl+K), `#tags` filter chips (md/txt notes only); pin; delete with confirm, unused images garbage-collected; clickable task checkboxes; toolbar + Ctrl+B / Ctrl+I, Alt+N new note, Ctrl+. focus mode; paste/drop/pick images (downscaled to 1200px webp, stored by id as `img:<id>`); Edit / Split / Preview views; draggable split divider (mouse, touch, arrows, dbl-click reset, persisted, clamped 15–85 %); synced scroll; light/dark theme with matching highlight CSS; word count / reading time / save status, storage-full warning; single-note download in its own extension; backup as JSON (full) / TXT / MD with `=== NOTE BREAK ===` separators; import of backups, md, txt, html, csv/tsv and ~40 code extensions (binary files rejected), newer-copy-wins merge by id; PWA install + offline.

localStorage keys: `md-notes`, `md-images`, `md-theme`, `md-view`, `md-split`, `md-notes-corrupt` (backup of unparseable data).

## Goals

1. Same app, same behavior, rewritten in **strict TypeScript**, built with **Vite**.
2. Code split into small, clearly named modules; pure logic separate from DOM code.
3. **Unit tests** (Vitest) for all pure logic.
4. **ESLint + Prettier**, one `npm run check` that runs typecheck + lint + tests.
5. **GitHub Actions**: CI on every push/PR (install, typecheck, lint, test, build); deploy `dist/` to **GitHub Pages** on push to `main`.
6. **Portfolio README**: one-line pitch, live demo link, screenshots (light + dark), feature list, tech stack, short architecture section, how to run, how tests run, CI badge.
7. MIT `LICENSE`, `.gitignore`, git repo initialised with a clean first history.

## Non-goals

- New user features. (Ideas like trash, history, `[[links]]`, math are for later.)
- A UI framework (React etc.), state libraries, a backend, accounts, sync.
- Visual redesign. Small polish is fine; the look stays.
- End-to-end browser tests (Playwright). Unit tests only for now.

## Anti-goals (failure even if it "works")

- **Losing existing notes**: the same localStorage keys and data shape must load unchanged; old JSON backups (bare array and `{notes, images}`) must still import.
- Behavior regressions vs. the current `index.html` (it is the reference).
- Over-engineering: classes/abstractions/patterns with one use, a DI container, an event bus. Plain functions and modules.
- Weakening security: preview HTML must still go through DOMPurify; imported image URLs must still be restricted to `data:image/`.
- Breaking offline/PWA.

## Constraints

- Node 22 / npm 11 available locally. `gh` CLI is **not** installed: the user creates the GitHub repo and pushes; we give them the exact commands.
- GitHub Pages serves under `/<repo>/`, so Vite `base: './'` (relative), and manifest / service worker paths stay relative.
- Libraries move from CDN to **npm dependencies** and get bundled (better offline, versions pinned in `package-lock.json`). highlight.js: import `highlight.js/lib/common` (same language set as the current CDN bundle). Its two theme CSS files are imported and toggled the way they are today (light/dark), or via an equivalent the builder picks.
- Service worker: keep the network-first strategy; move `sw.js`, `manifest.json` and icons to Vite's `public/` so they keep fixed names. Bump the cache name.

## Approaches considered

| | Approach | Trade-off |
|---|---|---|
| A | Keep plain JS, split into ES modules, add Vitest + lint | Smallest change, but no TypeScript, so it shows less of what job posts ask for. |
| **B** | **TypeScript + Vite, split into modules, tests, lint, CI, Pages deploy** | **Chosen by the user.** Shows TS and modern tooling while keeping the working app; costs a build step. |
| C | Rewrite in React + TypeScript | Shows a framework, but it's a full rewrite of a working app with high regression risk for the same result. |

## Design (decided)

**Layout**

```
index.html            markup only (current <body> structure, ids unchanged)
src/
  main.ts             entry: imports CSS, wires events, first render, registers SW
  style.css           current CSS, moved as-is
  types.ts            Note, NoteType, Images, Settings types
  storage.ts          load/save notes, images, settings; corrupt-data backup; quota-safe store()
  notes.ts            title, tagsOf, noteTags, visible (filter + pin/updated sort), toggleTask
  formats.ts          FORMATS, parseCSV, fenced, toMarkdown, extOf, file name helpers
  importExport.ts     fileToNotes, CODE/EXT tables, accept list, backup builders, mergeBackup
  images.ts           withImages, downscale + store, garbage collect
  editor.ts           insert / wrap / prefix, toolbar actions, keyboard shortcuts
  render.ts           renderList, renderPreview, renderAll, status line
  ui.ts               theme, view modes, focus mode, split divider, synced scroll
public/               sw.js, manifest.json, icon.svg, icon-192.png, icon-512.png
tests/                *.test.ts for notes, formats, importExport, images (pure parts)
.github/workflows/    ci.yml (check + build), deploy.yml (Pages)
```

Pure modules (`notes`, `formats`, `importExport`, the pure half of `images`) take data in and return data, with no DOM, so they test without jsdom. DOM modules stay thin.

**State**: one small module-level state object (notes, images, current id, query, tag, saved flag) exported from one place; no store library.

**Tests must cover at least**: tag parsing (dedupe, case, heading not a tag, `#include` ignored for code notes); task toggling (nth box, `*`/`1.` markers); CSV (quotes, escaped quotes, CRLF, `;` and tab delimiters, empty lines); fence length with inner backticks; `fileToNotes` per type, NOTE_BREAK split, unknown extension → code; backup merge (new id added, newer wins, older skipped, bad image URL rejected, old bare-array backup); `extOf`; `withImages`.

**Scripts**: `dev`, `build`, `preview`, `test`, `lint`, `typecheck`, `check` (typecheck + lint + test), `format`.

**Repo**: name `markdown-notes` (my call, easy to change). Initial commits split sensibly (tooling, port, tests, CI, README). The README screenshots are taken from the built app (light + dark) and committed under `docs/`. A demo GIF is optional; the user can record one later.

## Calls made after the builder check (Claude's calls, user can override)

- **Where / history**: port happens in this same folder. First commit = the current single-file app as-is, tagged `v1-single-file`, so the reference stays in history and can be diffed and run (`git show v1-single-file:index.html`). Then the port replaces it. Root `sw.js`, `manifest.json`, icons move to `public/`. `.claude/` is git-ignored.
- **Offline**: better than parity. A tiny inline Vite plugin in `vite.config.ts` writes the built asset list (hashed JS/CSS, icons, manifest, `./`) into `dist/sw.js` at build time, and the worker precaches it on install, so a first visit then going offline works. `public/sw.js` keeps its fixed name; the plugin only fills a placeholder. No `vite-plugin-pwa`.
- **Known quirks are preserved**, not fixed (tasks counted inside code fences, `#words` inside code blocks of md/txt notes). Tests encode current behavior; each quirk keeps its `shortcut:` comment. Fixing them is a later feature.
- **Verifying DOM parts**: unit tests cover pure logic. DOM features (split divider, paste/drop, backup popover, shortcuts, theme/highlight, views, offline) are checked by hand against a checklist in the built app (`npm run build && npm run preview`) in a browser, the same way they were checked before. No Playwright in the repo. README screenshots come from that same browser session.

## Owner

- GitHub user **Dizzy1907** (from the user). Repo `https://github.com/Dizzy1907/markdown-notes`, live demo `https://dizzy1907.github.io/markdown-notes/`.
- `LICENSE` copyright and `package.json` author: `Dizzy1907` (Claude's call: no real name was given; the user can swap it in later).

## Left to the builder

Exact function boundaries inside each module, ESLint rule set (start from `typescript-eslint` recommended), Prettier style, how highlight theme CSS is toggled, test file layout, commit granularity.
