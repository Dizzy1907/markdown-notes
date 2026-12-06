# Markdown Notes

Write markdown on the left, see it rendered on the right. Notes save in your browser (localStorage), no server needed.

## Features

- Live preview with GitHub-style markdown: tables, task lists, code highlighting
- Each note has a format: Markdown, plain text, code (any language, highlighted), HTML (rendered safely) or CSV (shown as a table)
- Search notes, and filter by `#tags` written anywhere in a note
- Light and dark theme (follows your system by default)
- Formatting toolbar, word count and reading time
- Download a note as `.md`; back up all notes as `.json` (full), `.txt` or `.md`
- Import backups, `.md`, `.txt` and other text files (code, CSV, logs, config…); each file gets the matching format
- Pin notes to the top, tick task boxes right in the preview
- Paste or drop images into a note (shrunk to save space)
- Edit / Split / Preview views, focus mode, scroll kept in sync
- Installable app that works offline (PWA)

## Shortcuts

| Key | Action |
| --- | --- |
| Ctrl+B / Ctrl+I | Bold / italic |
| Ctrl+K | Search notes (Enter opens first match, Esc clears) |
| Alt+N | New note |
| Ctrl+. | Focus mode (hide sidebar) |

## Run

Open `index.html` in a browser. For the offline/install feature, serve it over http, e.g. `python -m http.server`, then open http://localhost:8000.

## Put it online (free)

1. Push this folder to a GitHub repo.
2. Repo → Settings → Pages → Source: `main` branch, `/ (root)`.
3. Site goes live at `https://<your-username>.github.io/<repo-name>/`.

## Built with

- Plain HTML, CSS, JavaScript
- [marked](https://github.com/markedjs/marked) for markdown
- [DOMPurify](https://github.com/cure53/DOMPurify) to keep rendered HTML safe
