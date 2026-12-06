# Markdown Notes: TypeScript + Vite Port Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Port the working single-file `index.html` notes app to strict TypeScript + Vite with tests, lint, CI, Pages deploy and a portfolio README, with zero behavior change.

**Architecture:** Pure logic (`notes`, `formats`, `importExport`, `images`, `storage`) is plain functions over plain data and is unit-tested with Vitest, no DOM. Thin DOM modules (`render`, `editor`, `ui`, `main`) wire it to the existing markup, whose element ids stay unchanged. The old inline script stays live until Task 5 replaces it, so the app works between tasks.

**Tech Stack:** TypeScript 5 (strict), Vite 6, Vitest, ESLint 9 flat config + typescript-eslint, Prettier, marked 12, DOMPurify 3, highlight.js 11 (`lib/common`), GitHub Actions + GitHub Pages.

**Spec:** `docs/superpowers/specs/2026-12-06-typescript-vite-port-design.md`. Behavior reference: `git show v1-single-file:index.html` (after Task 1).

## Global Constraints

- Behavior must match `v1-single-file:index.html` exactly, including its `shortcut:` quirks (tasks counted inside code fences; `#words` inside code blocks of md/txt notes are tags).
- localStorage keys unchanged: `md-notes`, `md-images`, `md-theme`, `md-view`, `md-split`, `md-notes-corrupt`.
- Old notes may have numeric `id` (from `Date.now()`) and no `type`/`lang`/`name`/`pinned`; they must load. Old backups (bare array, and `{notes, images}`) must import.
- Preview HTML always goes through `DOMPurify.sanitize`. Imported images only if id matches `/^\w+$/` and url starts with `data:image/`.
- Vite `base: './'`. `public/` holds `sw.js`, `manifest.json`, `icon.svg`, `icon-192.png`, `icon-512.png` with fixed names.
- No new user features, no framework, no state library, no classes-with-one-use.
- Owner: `Dizzy1907`. Repo `markdown-notes`. Live URL `https://dizzy1907.github.io/markdown-notes/`.
- Every code task ends green on `npm run check`.

## Review Focus

1. A browser that already has v1 data (numeric ids, no `type`) opens the new build: every note shows, as Markdown → Task 4 `storage.test.ts` "loads v1 data".
2. `md-notes` holds broken JSON: original string copied to `md-notes-corrupt`, app starts with the welcome note → Task 4 "corrupt data is backed up".
3. Storage full (`setItem` throws): save reports failure, status bar shows the NOT SAVED warning, nothing crashes → Task 4 "store returns false on quota error" + Task 5 manual check.
4. Hostile backup file: `javascript:` image url, id `a"b`, non-string text: bad parts rejected, nothing executed → Task 3 `importExport.test.ts` "rejects unsafe images" / "rejects invalid backup".
5. Served from `/markdown-notes/` subpath on Pages: all asset URLs relative → Task 6 build check greps `dist/index.html` for `="./assets/`.

---

### Task 1: Baseline commit

**Files:**
- Create: `.gitignore`

- [ ] **Step 1:** `git init -b main`. Create `.gitignore` with: `node_modules/`, `dist/`, `.claude/`, `coverage/`, `*.log`.
- [ ] **Step 2:** Commit everything else as-is and tag it.

```bash
git add -A
git commit -m "chore: single-file version of Markdown Notes"
git tag v1-single-file
```

Expected: `git show v1-single-file:index.html | head -3` prints the doctype.

---

### Task 2: Tooling + `types.ts` + `notes.ts`

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `eslint.config.js`, `.prettierrc`, `src/types.ts`, `src/notes.ts`, `tests/notes.test.ts`
- Move (git mv): `sw.js`, `manifest.json`, `icon.svg`, `icon-192.png`, `icon-512.png` → `public/`

**Interfaces:**
- Produces (`src/types.ts`):
  ```ts
  export type NoteType = 'md' | 'txt' | 'code' | 'html' | 'csv';
  export interface Note { id: string | number; text: string; updated: number; pinned?: boolean; type?: NoteType; lang?: string; name?: string; }
  export type Images = Record<string, string>;
  ```
- Produces (`src/notes.ts`):
  `FORMATS: Record<NoteType, string>` (`md:'Markdown', txt:'Plain text', code:'Code', html:'HTML', csv:'CSV table'`),
  `typeOf(n: Note): NoteType`, `title(n: Note): string`, `tagsOf(text: string): string[]`, `noteTags(n: Note): string[]`,
  `toggleTask(text: string, i: number): string`, `visible(notes: Note[], query: string, tag: string | null): Note[]`, `uid(): string`, `WELCOME: string` (copy verbatim from v1).

- [ ] **Step 1: Tooling.** `npm init -y`, set `"name": "markdown-notes"`, `"private": true`, `"type": "module"`, `"author": "Dizzy1907"`, `"license": "MIT"`. Install deps `marked@12 dompurify@3 highlight.js@11`; dev deps `vite typescript vitest eslint @eslint/js typescript-eslint globals prettier`. Scripts:
  `dev: vite`, `build: tsc --noEmit && vite build`, `preview: vite preview`, `test: vitest run`, `lint: eslint .`, `typecheck: tsc --noEmit`, `format: prettier --write .`, `check: npm run typecheck && npm run lint && npm test`.
  `tsconfig.json`: `strict`, `noUncheckedIndexedAccess`, `target/lib ES2022 + DOM + DOM.Iterable`, `module ESNext`, `moduleResolution bundler`, `types: ["vite/client"]`, include `src`, `tests`, `vite.config.ts`. `vite.config.ts`: `base: './'`. ESLint: `@eslint/js` recommended + `typescript-eslint` recommended, browser globals, ignore `dist`, `public`. Prettier: `singleQuote`, `printWidth: 120`.
- [ ] **Step 2: Write failing tests** `tests/notes.test.ts`:
  ```ts
  typeOf({ id: 1, text: '', updated: 0 }) === 'md'                       // v1 note
  typeOf({ id: 1, text: '', updated: 0, type: 'bogus' as never }) === 'md'
  title({ id: 1, text: '## Hello\nbody', updated: 0 }) === 'Hello'
  title({ id: 1, text: 'x', updated: 0, name: 'a.py' }) === 'a.py'
  title({ id: 1, text: '  \n', updated: 0 }) === 'Untitled'
  tagsOf('# Head\nhi #Work and #work #a-b') → ['work', 'a-b']
  tagsOf('```\n#incode\n```') → ['incode']                                  // preserved quirk
  noteTags({ ..., type: 'code', text: '#include <x>' }) → []
  toggleTask('- [ ] a\n* [x] b\n1. [ ] c', 1) === '- [ ] a\n* [ ] b\n1. [ ] c'
  toggleTask('- [ ] a', 0) === '- [x] a'
  visible(): pinned first, then newest `updated`; query is case-insensitive substring of text; tag filters via noteTags
  ```
- [ ] **Step 3:** Run `npx vitest run tests/notes.test.ts` → FAIL (module missing).
- [ ] **Step 4:** Implement `src/types.ts` and `src/notes.ts`, porting the v1 functions; `visible` takes its inputs as parameters instead of globals. `uid()` = v1 `Date.now().toString(36) + Math.random().toString(36).slice(2, 7)`.
- [ ] **Step 5:** `npm run check` → all green. Open `npm run dev`: the page still works (old inline script still in `index.html`; Vite serves it; icons now from `public/`).
- [ ] **Step 6: Commit** `git add -A && git commit -m "build: TypeScript, Vite, Vitest, ESLint; port note helpers"`

---

### Task 3: `formats.ts`, `images.ts`, `importExport.ts`

**Files:**
- Create: `src/formats.ts`, `src/images.ts`, `src/importExport.ts`, `tests/formats.test.ts`, `tests/images.test.ts`, `tests/importExport.test.ts`

**Interfaces:**
- Consumes: `Note`, `NoteType`, `Images`, `typeOf`, `title`, `uid`, `FORMATS` (Task 2).
- Produces:
  - `formats.ts`: `parseCSV(text: string): string[][]`, `fenced(text: string, lang?: string): string`, `CODE: Record<string, string>` and `EXT_TYPE: Record<string, NoteType>` (copy verbatim from v1), `extOf(n: Note): string`, `fileName(n: Note): string`, `toMarkdown(n: Note, images: Images): string`.
  - `images.ts`: `withImages(text: string, images: Images): string`, `unusedImageIds(notes: Note[], images: Images): string[]`, `isSafeImage(id: string, url: unknown): boolean`.
  - `importExport.ts`: `NOTE_BREAK = '\n\n=== NOTE BREAK ===\n\n'`, `acceptList(): string`, `fileToNotes(name: string, text: string): Array<Pick<Note, 'text' | 'type' | 'lang' | 'name'>>`, `parseBackup(text: string): { notes: Note[]; images: Images } | null`, `mergeBackup(notes: Note[], images: Images, backup: { notes: Note[]; images: Images }): number` (mutates both, returns count added/updated), `buildBackup(kind: 'json' | 'txt' | 'md', notes: Note[], images: Images): { content: string; mime: string }`.

- [ ] **Step 1: Write failing tests.**
  - formats: `parseCSV('a,"b,""c"""\r\n1,2\n')` → `[['a','b,"c"'],['1','2']]`; `parseCSV('a;b\n1;2')` → `[['a','b'],['1','2']]`; `parseCSV('a\tb\n\n1\t2')` → `[['a','b'],['1','2']]`; `fenced('print(1)', 'python')` === "```python\nprint(1)\n```\n"; `fenced('x ``` y')` starts with "````"; `extOf` → `md` / `csv` / `py` (code note named `x.py`) / `go` (code, no name, lang `go`) / `txt` (code, no name, lang `''`); `fileName({..., text:'# My Note!'})` === `'My-Note'`; `toMarkdown` of a csv note is fenced with `csv`.
  - images: `withImages('![a](img:k1)', { k1: 'data:image/png;base64,AA' })` === `'![a](data:image/png;base64,AA)'`; unknown id left as-is; `unusedImageIds([{text:'img:k1'}], {k1, k2})` → `['k2']`; `isSafeImage('k1','data:image/webp;base64,x')` true; `isSafeImage('a"b', 'data:image/png;...')` false; `isSafeImage('k1', 'javascript:alert(1)')` false; non-string url false.
  - importExport: `fileToNotes('a.txt', 'one' + NOTE_BREAK + 'two').map(n => n.text)` → `['one','two']`; `fileToNotes('x.py','p')[0]` → `{ text:'p', type:'code', name:'x.py', lang:'python' }`; `.csv`/`.tsv` → `csv`; `.html` → `html` with name; `.md` → `md` without name; `Makefile` (no ext) → `code`, lang `''`; `parseBackup('[{"text":"a"}]')` → 1 note (old format); `parseBackup('{"x":1}')` → `null`; `parseBackup('[{"text":5}]')` → `null`; **"rejects unsafe images"**: backup images `{ ok:'data:image/png;..', 'a"b':'data:image/png;..', bad:'javascript:x' }` → only `ok` merged; `mergeBackup` adds new id, replaces older copy when backup `updated` is newer, skips when older, keeps `type/lang/name/pinned`, invalid `type` becomes `'md'`; `buildBackup('txt', …)` replaces `![n](img:id)` with `[image: n]` and joins with `NOTE_BREAK`; `buildBackup('json', …)` round-trips through `parseBackup`; `acceptList()` contains `text/*`, `.md`, `.py`, `.csv`.
- [ ] **Step 2:** Run `npx vitest run` → new tests FAIL.
- [ ] **Step 3:** Implement the three modules by porting the v1 functions (no DOM, no globals: images passed in). `parseCSV` keeps v1's delimiter guess (`,` `;` `\t`, most frequent in first line).
- [ ] **Step 4:** `npm run check` → green.
- [ ] **Step 5: Commit** `git commit -am "feat: port formats, images and import/export logic with tests"` (add new files first).

---

### Task 4: `storage.ts`

**Files:**
- Create: `src/storage.ts`, `tests/storage.test.ts`

**Interfaces:**
- Consumes: `Note`, `Images`, `uid`, `WELCOME`.
- Produces: `type KV = Pick<Storage, 'getItem' | 'setItem'>`; `KEYS = { notes:'md-notes', images:'md-images', theme:'md-theme', view:'md-view', split:'md-split' } as const`; `store(kv: KV, key: string, value: unknown): boolean`; `loadNotes(kv: KV): Note[]` (never empty: welcome note if none); `loadImages(kv: KV): Images`.

- [ ] **Step 1: Write failing tests** with a `Map`-backed fake KV:
  - "loads v1 data": `md-notes` = `[{"id":1733500000000,"text":"# Old"}]` → one note, `id` 1733500000000, `updated` is a number, title `Old`.
  - "corrupt data is backed up": `md-notes` = `'{oops'` → `md-notes-corrupt` holds `'{oops'`, result is the welcome note.
  - empty storage → exactly one note whose text equals `WELCOME`.
  - "store returns false on quota error": `setItem` throws `DOMException('', 'QuotaExceededError')` → `false`, no throw.
  - `loadImages` with broken JSON → `{}`.
- [ ] **Step 2:** `npx vitest run tests/storage.test.ts` → FAIL.
- [ ] **Step 3:** Implement, porting v1 load logic.
- [ ] **Step 4:** `npm run check` → green.
- [ ] **Step 5: Commit** `git add -A && git commit -m "feat: storage layer with v1 data compatibility"`

---

### Task 5: DOM port — replace the inline script

**Files:**
- Create: `src/state.ts`, `src/render.ts`, `src/editor.ts`, `src/ui.ts`, `src/files.ts`, `src/main.ts`, `src/style.css`
- Modify: `index.html` (keep `<body>` markup and every id; remove `<style>`, inline `<script>`, the five CDN `<script>/<link>` tags; add `<script type="module" src="./src/main.ts">`)

**Interfaces:**
- Consumes: everything from Tasks 2–4.
- Produces: `state.ts` exports one object `state: { notes: Note[]; images: Images; current: Note['id']; query: string; tag: string | null; saved: boolean }`, plus `note(): Note`, `save(): boolean`, `setText(text: string): void`. `render.ts`: `renderList()`, `renderPreview()`, `renderAll()`. `editor.ts`: `insert`, `wrap`, `prefix`, `actions`, `newNote()`, image paste/drop/pick. `ui.ts`: theme, views, focus, split divider, synced scroll. `files.ts`: download, backup menu, import. `main.ts`: imports CSS, calls each module's `init*()`, `renderAll()`, registers the SW only when `import.meta.env.PROD`.

- [ ] **Step 1:** Move the CSS verbatim to `src/style.css`. Port the remaining v1 DOM code into the modules above, calling the pure functions from Tasks 2–4. highlight.js: `import hljs from 'highlight.js/lib/common'`; theme CSS via `import light from 'highlight.js/styles/github.css?inline'` / `github-dark.css?inline`, written into one `<style id="hl-theme">` on theme change. `$('lang')` options from `hljs.listLanguages()`.
- [ ] **Step 2:** `npm run check` → green; `npm run build` → no errors.
- [ ] **Step 3: Manual check** in `npm run dev`, fresh profile and then with v1 data pasted into `md-notes` (numeric id, no type). Each must behave as in v1:
  welcome note renders, code highlighted · new note (button + Alt+N) · typing saves, survives reload · search Ctrl+K, Enter opens, Esc clears · tag chip filters · pin moves to top · delete asks, removes, unused image gone from `md-images` · task checkbox flips text · all toolbar buttons, Ctrl+B / Ctrl+I, Ctrl+Z after toolbar use · paste / drop / pick image, 1200px wide, own line · each format: txt plain, code + language highlight, html sanitized (`<img src=x onerror=alert(1)>` shows no alert), csv table · download button extension per format · backup JSON / TXT / MD, menu closes · import json, txt backup (splits), .py, .csv, binary rejected · theme toggle, highlight colors follow · Edit / Split / Preview, focus Ctrl+. · divider drag, arrows, dbl-click, persisted · synced scroll · fill storage (`localStorage.setItem('x', 'a'.repeat(5e6))` until it throws) then type → status shows NOT SAVED.
- [ ] **Step 4: Commit** `git add -A && git commit -m "refactor: move app to typed modules, bundle libraries"`

---

### Task 6: Offline precache

**Files:**
- Modify: `public/sw.js`, `vite.config.ts`

**Interfaces:**
- Produces: in `public/sw.js` the exact token `/*__PRECACHE__*/['./']` as the precache list; cache name `md-notes-v2`. A Vite plugin `precacheList()` (`apply: 'build'`, hook `writeBundle`) replaces that token in `dist/sw.js` with the JSON array `['./', ...all bundle file names, 'manifest.json', 'icon.svg', 'icon-192.png', 'icon-512.png']`.

- [ ] **Step 1:** Implement plugin + token. SW install does `cache.addAll(PRECACHE)`; fetch stays network-first with cache fallback.
- [ ] **Step 2:** `npm run build`, then check:
  - `grep -o "assets/index-[^\"']*\.js" dist/sw.js` prints the hashed bundle.
  - `grep -c '="./assets/' dist/index.html` ≥ 1 and `grep -c '="/assets/' dist/index.html` = 0 (Review Focus 5).
- [ ] **Step 3: Manual:** `npm run preview`, load once, devtools Network → Offline, reload → app loads with notes.
- [ ] **Step 4: Commit** `git commit -am "feat: precache built assets for offline use"`

---

### Task 7: CI, Pages deploy, LICENSE, README

**Files:**
- Create: `.github/workflows/ci.yml`, `.github/workflows/deploy.yml`, `LICENSE`, `docs/screenshot-light.png`, `docs/screenshot-dark.png`
- Modify: `README.md`

- [ ] **Step 1:** `ci.yml`: on `push` and `pull_request`; Node 22, `npm ci`, `npm run check`, `npm run build`. `deploy.yml`: on push to `main` + `workflow_dispatch`; permissions `pages: write`, `id-token: write`; build, `actions/upload-pages-artifact` with `dist`, `actions/deploy-pages`. `LICENSE`: MIT, `Copyright (c) 2026 Dizzy1907`.
- [ ] **Step 2:** Screenshots from `npm run preview` at 1280×800 with a few sample notes (one md with code + tasks, one csv, one code): light and dark, saved to `docs/`.
- [ ] **Step 3:** README, in this order: title + one-line pitch; badges (CI `https://github.com/Dizzy1907/markdown-notes/actions/workflows/ci.yml/badge.svg`, MIT); **Live demo** link; light screenshot; Features (current list); Tech stack; Architecture (module map from spec, one line each, "pure logic is unit-tested, DOM layer is thin"); Getting started (`npm install`, `npm run dev`, `npm run check`, `npm run build`); Shortcuts table; Privacy note (notes stay in your browser); License.
- [ ] **Step 4:** `npm run check && npm run build` → green.
- [ ] **Step 5: Commit** `git add -A && git commit -m "docs: README, license, CI and Pages deploy"`
- [ ] **Step 6:** Give the user the publish steps (not run by us): create empty repo `markdown-notes` on GitHub; `git remote add origin https://github.com/Dizzy1907/markdown-notes.git`; `git push -u origin main --tags`; repo Settings → Pages → Source: **GitHub Actions**.
