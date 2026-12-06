import type { Images, Note } from './types';
import { WELCOME, uid } from './notes';

export type KV = Pick<Storage, 'getItem' | 'setItem'>;

export const KEYS = {
  notes: 'md-notes',
  images: 'md-images',
  theme: 'md-theme',
  view: 'md-view',
  split: 'md-split',
} as const;

const valid = (a: unknown): a is Partial<Note>[] =>
  Array.isArray(a) && a.every((n) => !!n && typeof (n as Note).text === 'string');

// returns false on quota errors instead of throwing
export function store(kv: KV, key: string, value: unknown): boolean {
  try {
    kv.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function loadNotes(kv: KV): Note[] {
  const raw = kv.getItem(KEYS.notes);
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw || '[]');
  } catch {
    parsed = null;
  }
  // keep bad data, never silently wipe it
  if (!valid(parsed)) {
    kv.setItem(KEYS.notes + '-corrupt', raw ?? '');
    parsed = [];
  }
  const notes = parsed as Partial<Note>[];
  notes.forEach((n) => {
    n.id ??= uid();
    n.updated ??= Date.now();
  });
  if (!notes.length) notes.push({ id: uid(), text: WELCOME, updated: Date.now() });
  return notes as Note[];
}

export function loadImages(kv: KV): Images {
  try {
    return (JSON.parse(kv.getItem(KEYS.images) || '{}') as Images | null) || {};
  } catch {
    return {};
  }
}
