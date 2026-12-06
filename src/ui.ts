import lightCss from 'highlight.js/styles/github.css?inline';
import darkCss from 'highlight.js/styles/github-dark.css?inline';
import { KEYS } from './storage';
import { visible } from './notes';
import { renderAll, renderList } from './render';
import { actions, newNote } from './editor';
import { $, state } from './state';

// --- view modes
export function setView(v: string): void {
  document.querySelector('main')!.dataset.view = v;
  document
    .querySelectorAll<HTMLElement>('[data-view]')
    .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === v)));
  localStorage.setItem(KEYS.view, v);
}

// --- draggable divider between editor and preview (mouse, touch, arrow keys)
let splitPct = 50;
function setSplit(pct: number): void {
  splitPct = Math.min(85, Math.max(15, pct));
  document.querySelector<HTMLElement>('.panes')!.style.setProperty('--split', splitPct + '%');
  $('split').setAttribute('aria-valuenow', String(Math.round(splitPct)));
  localStorage.setItem(KEYS.split, String(splitPct));
}

const toggleFocus = () => $('focus').setAttribute('aria-pressed', String(document.body.classList.toggle('focus')));

// --- theme: one <style> holds the active highlight.js theme
function setTheme(t: string): void {
  document.documentElement.dataset.theme = t;
  let hl = document.getElementById('hl-theme');
  if (!hl) {
    hl = document.createElement('style');
    hl.id = 'hl-theme';
    document.head.append(hl);
  }
  hl.textContent = t === 'dark' ? darkCss : lightCss;
  $('theme').textContent = t === 'dark' ? '☀ Light' : '☾ Dark';
  localStorage.setItem(KEYS.theme, t);
}

export function initUi(): void {
  setView(localStorage.getItem(KEYS.view) || 'split');

  const split = $('split');
  split.onpointerdown = (e) => {
    e.preventDefault();
    split.setPointerCapture(e.pointerId);
    split.classList.add('drag');
  };
  split.onpointermove = (e) => {
    if (!split.hasPointerCapture(e.pointerId)) return;
    const r = document.querySelector('.panes')!.getBoundingClientRect();
    setSplit(((e.clientX - r.left) / r.width) * 100);
  };
  split.onpointerup = split.onpointercancel = () => split.classList.remove('drag');
  split.onkeydown = (e) => {
    const d = { ArrowLeft: -5, ArrowRight: 5 }[e.key];
    if (d) {
      e.preventDefault();
      setSplit(splitPct + d);
    }
  };
  split.ondblclick = () => setSplit(50);
  setSplit(Number(localStorage.getItem(KEYS.split)) || 50);

  $('focus').onclick = toggleFocus;
  const ed = $<HTMLTextAreaElement>('editor'),
    pv = $('preview');
  ed.onscroll = () => {
    // keep preview at the same spot as the editor
    pv.scrollTop = (ed.scrollTop / (ed.scrollHeight - ed.clientHeight || 1)) * (pv.scrollHeight - pv.clientHeight);
  };

  $('theme').onclick = () => setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
  setTheme(localStorage.getItem(KEYS.theme) || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));

  const search = $<HTMLInputElement>('search');
  search.oninput = () => {
    state.query = search.value.trim().toLowerCase();
    renderList();
  };
  search.onkeydown = (e) => {
    const first = visible(state.notes, state.query, state.tag)[0];
    if (e.key === 'Enter' && first) {
      state.current = first.id;
      renderAll();
      ed.focus();
    }
    if (e.key === 'Escape') {
      search.value = '';
      state.query = '';
      renderList();
    }
  };
  document.onkeydown = (e) => {
    const mod = e.ctrlKey || e.metaKey,
      k = e.key.toLowerCase();
    if (mod && k === 'k') {
      e.preventDefault();
      search.focus();
      search.select();
    } else if (e.altKey && k === 'n') {
      e.preventDefault();
      newNote();
    } else if (mod && k === '.') {
      e.preventDefault();
      toggleFocus();
    } else if (mod && (e.target as HTMLElement).id === 'editor' && (k === 'b' || k === 'i')) {
      e.preventDefault();
      actions[k === 'b' ? 'bold' : 'italic']!();
    }
  };
}
