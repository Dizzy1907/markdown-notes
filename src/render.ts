import DOMPurify from 'dompurify';
import hljs from 'highlight.js/lib/common';
import { marked } from 'marked';
import { FORMATS, title, typeOf, uid, visible, noteTags, toggleTask } from './notes';
import { extOf, parseCSV } from './formats';
import { unusedImageIds, withImages } from './images';
import { KEYS, store } from './storage';
import { $, note, save, setText, state } from './state';

export function renderList(): void {
  const all = [...new Set(state.notes.flatMap(noteTags))].sort();
  if (state.tag && !all.includes(state.tag)) state.tag = null;
  $('tags').replaceChildren(
    ...all.map((t) => {
      const b = document.createElement('button');
      b.textContent = '#' + t;
      b.setAttribute('aria-pressed', String(t === state.tag));
      b.onclick = () => {
        state.tag = t === state.tag ? null : t;
        renderList();
      };
      return b;
    }),
  );
  const vis = visible(state.notes, state.query, state.tag);
  if (!vis.length) {
    const li = document.createElement('li');
    li.className = 'empty';
    li.textContent = 'No notes match';
    $('list').replaceChildren(li);
    return;
  }
  $('list').replaceChildren(
    ...vis.map((n) => {
      const li = document.createElement('li');
      li.className = n.id === state.current ? 'active' : '';
      const open = document.createElement('button');
      open.className = 'open';
      open.textContent = title(n);
      open.onclick = () => {
        state.current = n.id;
        renderAll();
      };
      const pin = document.createElement('button');
      pin.className = 'pin';
      pin.textContent = '📌';
      pin.setAttribute('aria-label', 'Pin ' + title(n));
      pin.setAttribute('aria-pressed', String(!!n.pinned));
      pin.onclick = () => {
        n.pinned = !n.pinned;
        save();
        renderList();
      };
      const del = document.createElement('button');
      del.className = 'del';
      del.textContent = '×';
      del.setAttribute('aria-label', 'Delete ' + title(n));
      del.onclick = () => {
        if (!confirm(`Delete "${title(n)}"?`)) return;
        state.notes = state.notes.filter((x) => x.id !== n.id);
        if (!state.notes.length) state.notes.push({ id: uid(), text: '', updated: Date.now() });
        if (n.id === state.current)
          state.current = visible(state.notes, state.query, state.tag)[0]?.id ?? state.notes[0]!.id;
        for (const id of unusedImageIds(state.notes, state.images)) delete state.images[id]; // drop images no note uses anymore
        store(localStorage, KEYS.images, state.images);
        save();
        renderAll();
      };
      li.append(pin, open, del);
      return li;
    }),
  );
}

export function renderPreview(): void {
  const n = note(),
    text = n.text,
    type = typeOf(n),
    pv = $('preview');
  if (type === 'md')
    pv.innerHTML = DOMPurify.sanitize(marked.parse(withImages(text, state.images), { async: false }) as string);
  else if (type === 'html') pv.innerHTML = DOMPurify.sanitize(text);
  else if (type === 'csv') {
    const table = document.createElement('table');
    parseCSV(text).forEach((row, i) => {
      const tr = table.insertRow();
      row.forEach((cell) => {
        const c = document.createElement(i ? 'td' : 'th');
        c.textContent = cell;
        tr.append(c);
      });
    });
    pv.replaceChildren(table);
  } else {
    // txt and code: show as-is
    const pre = document.createElement('pre'),
      code = document.createElement('code');
    code.textContent = text;
    if (type === 'txt') pre.className = 'plain';
    else if (n.lang && hljs.getLanguage(n.lang)) code.className = 'language-' + n.lang; // no class = auto-detect
    pre.append(code);
    pv.replaceChildren(pre);
  }
  if (type !== 'txt') pv.querySelectorAll('pre code').forEach((el) => hljs.highlightElement(el as HTMLElement));
  if (type === 'md')
    pv.querySelectorAll<HTMLInputElement>('input[type=checkbox]').forEach((cb, i) => {
      cb.disabled = false;
      cb.onchange = () => setText(toggleTask(note().text, i));
    });
  const words = text.split(/\s+/).filter(Boolean).length;
  $('status').textContent =
    `${FORMATS[type]} · ${words} words · ${Math.max(1, Math.ceil(words / 200))} min read · ${text.length} chars · ` +
    (state.saved ? 'saved' : '⚠ NOT SAVED, storage full! Click Backup, then delete notes or images.');
}

export function renderAll(): void {
  const n = note(),
    type = typeOf(n),
    ed = $<HTMLTextAreaElement>('editor'),
    lang = $<HTMLSelectElement>('lang');
  ed.value = n.text;
  ed.spellcheck = type === 'md' || type === 'txt';
  document.querySelector('main')!.dataset.type = type;
  $<HTMLSelectElement>('type').value = type;
  if (n.lang && ![...lang.options].some((o) => o.value === n.lang)) lang.append(new Option(n.lang, n.lang));
  lang.value = n.lang || '';
  $('download').textContent = '⬇ .' + extOf(n);
  renderPreview();
  renderList();
}
