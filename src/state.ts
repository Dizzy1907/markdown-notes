import type { Images, Note } from './types';
import { KEYS, loadImages, loadNotes, store } from './storage';
import { renderList, renderPreview } from './render';

export const $ = <T extends HTMLElement = HTMLElement>(id: string): T => document.getElementById(id) as T;

const notes = loadNotes(localStorage);
export const state: {
  notes: Note[];
  images: Images;
  current: Note['id'];
  query: string;
  tag: string | null;
  saved: boolean;
} = { notes, images: loadImages(localStorage), current: notes[0]!.id, query: '', tag: null, saved: true };

// localStorage holds ~5 MB; on overflow, warn instead of losing the edit silently (see store)
export const save = (): boolean => (state.saved = store(localStorage, KEYS.notes, state.notes));
export const note = (): Note => state.notes.find((n) => n.id === state.current)!;

export function setText(text: string): void {
  note().text = text;
  note().updated = Date.now();
  if ($<HTMLTextAreaElement>('editor').value !== text) $<HTMLTextAreaElement>('editor').value = text;
  save();
  renderPreview();
  renderList();
}
