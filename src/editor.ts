import hljs from 'highlight.js/lib/common';
import { FORMATS, typeOf, uid } from './notes';
import { downscaleImage } from './images';
import { KEYS, store } from './storage';
import { renderAll } from './render';
import { setView } from './ui';
import { $, note, save, setText, state } from './state';
import type { NoteType } from './types';

const editor = () => $<HTMLTextAreaElement>('editor');

export function newNote(): void {
  state.query = '';
  state.tag = null;
  $<HTMLInputElement>('search').value = '';
  state.notes.push({ id: uid(), text: '', updated: Date.now() });
  state.current = state.notes.at(-1)!.id;
  save();
  renderAll();
  editor().focus();
}

// --- editing helpers: execCommand keeps Ctrl+Z working, setRangeText is the fallback
function insert(text: string, selFrom: number, selTo: number): void {
  const ed = editor(),
    s = ed.selectionStart;
  ed.focus();
  if (!document.execCommand('insertText', false, text)) {
    ed.setRangeText(text);
    ed.dispatchEvent(new Event('input'));
  }
  ed.setSelectionRange(s + selFrom, s + selTo);
}
function wrap(before: string, after: string, placeholder: string): void {
  const ed = editor(),
    sel = ed.value.slice(ed.selectionStart, ed.selectionEnd) || placeholder;
  insert(before + sel + after, before.length, before.length + sel.length);
}
function prefix(p: string): void {
  const ed = editor(),
    v = ed.value;
  const s = v.lastIndexOf('\n', ed.selectionStart - 1) + 1;
  let e = v.indexOf('\n', ed.selectionEnd);
  if (e < 0) e = v.length;
  ed.setSelectionRange(s, e);
  const out = v
    .slice(s, e)
    .split('\n')
    .map((l) => p + l)
    .join('\n');
  insert(out, out.length, out.length);
}
export const actions: Record<string, () => void> = {
  bold: () => wrap('**', '**', 'bold'),
  italic: () => wrap('*', '*', 'italic'),
  strike: () => wrap('~~', '~~', 'text'),
  code: () => wrap('`', '`', 'code'),
  link: () => wrap('[', '](https://)', 'link text'),
  codeblock: () => wrap('\n```\n', '\n```\n', 'code'),
  h: () => prefix('## '),
  ul: () => prefix('- '),
  ol: () => prefix('1. '),
  task: () => prefix('- [ ] '),
  quote: () => prefix('> '),
  table: () => insert('\n| Col | Col |\n| --- | --- |\n| a | b |\n', 3, 6),
  image: () => $('imgfile').click(),
};

// --- images: shrink, store once, reference by id so the editor text stays short
async function addImage(file: File): Promise<void> {
  if (!file.type.startsWith('image/')) return;
  const url = await downscaleImage(file);
  const id = uid();
  state.images[id] = url;
  if (!store(localStorage, KEYS.images, state.images)) {
    delete state.images[id];
    alert('Storage full: image not added.');
    return;
  }
  const ed = editor(),
    nl = ed.selectionStart && ed.value[ed.selectionStart - 1] !== '\n' ? '\n' : '';
  insert(`${nl}![${file.name.replace(/[[\]]/g, '') || 'image'}](img:${id})\n`, 0, 0);
}
const imageFiles = (list: FileList | null | undefined): File[] =>
  typeOf(note()) !== 'md' ? [] : [...(list || [])].filter((f) => f.type.startsWith('image/')); // image syntax is markdown-only

export function initEditor(): void {
  const ed = editor();
  $('type').append(...Object.entries(FORMATS).map(([v, label]) => new Option(label, v)));
  $('lang').append(
    new Option('Auto-detect', ''),
    ...hljs
      .listLanguages()
      .sort()
      .map((l) => new Option(l, l)),
  );
  $('type').onchange = (e) => {
    note().type = (e.target as HTMLSelectElement).value as NoteType;
    note().updated = Date.now();
    save();
    renderAll();
  };
  $('lang').onchange = (e) => {
    note().lang = (e.target as HTMLSelectElement).value;
    save();
    renderAll();
  };
  $('toolbar').onclick = (e) => {
    const t = e.target as HTMLElement,
      b = t.closest<HTMLElement>('[data-act]'),
      v = t.closest<HTMLElement>('[data-view]');
    if (b) actions[b.dataset.act!]?.();
    if (v) setView(v.dataset.view!);
  };
  $('new').onclick = newNote;
  ed.oninput = () => setText(ed.value);

  const imgfile = $<HTMLInputElement>('imgfile');
  imgfile.onchange = async () => {
    for (const f of imageFiles(imgfile.files)) await addImage(f);
    imgfile.value = '';
  };
  ed.onpaste = async (e) => {
    const files = imageFiles(e.clipboardData?.files);
    if (!files.length) return;
    e.preventDefault();
    for (const f of files) await addImage(f);
  };
  ed.ondragover = (e) => {
    e.preventDefault();
    ed.classList.add('drop');
  };
  ed.ondragleave = () => ed.classList.remove('drop');
  ed.ondrop = async (e) => {
    ed.classList.remove('drop');
    const files = imageFiles(e.dataTransfer?.files);
    if (!files.length) return;
    e.preventDefault();
    for (const f of files) await addImage(f);
  };
}
