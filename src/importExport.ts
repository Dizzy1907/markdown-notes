import { CODE, EXT_TYPE, toMarkdown } from './formats';
import { isSafeImage } from './images';
import { FORMATS, uid } from './notes';
import type { Images, Note, NoteType } from './types';

// .txt/.md backups put this between notes; import splits on it
export const NOTE_BREAK = '\n\n=== NOTE BREAK ===\n\n';

export const acceptList = (): string =>
  ['text/*', ...[...Object.keys(EXT_TYPE), ...Object.keys(CODE)].map((x) => '.' + x)].join(',');

export function fileToNotes(name: string, text: string): Array<Pick<Note, 'text' | 'type' | 'lang' | 'name'>> {
  if (text.includes('=== NOTE BREAK ===')) // one of our own .txt/.md backups
    return text.split(/\n*=== NOTE BREAK ===\n*/).filter((t) => t.trim()).map((t) => ({ text: t }));
  const ext = name.includes('.') ? name.split('.').pop()!.toLowerCase() : '';
  const type = EXT_TYPE[ext] || 'code';
  if (type === 'md' || type === 'txt') return [{ text, type }];
  return [{ text, type, name, ...(type === 'code' && { lang: CODE[ext] || '' }) }];
}

export function parseBackup(text: string): { notes: Note[]; images: Images } | null {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  const obj = data as { notes?: unknown; images?: unknown } | null;
  const list = Array.isArray(data) ? data : obj?.notes; // old backups are a bare array
  if (!Array.isArray(list) || !list.every((n) => n && typeof n.text === 'string')) return null;
  const images = !Array.isArray(data) && obj?.images && typeof obj.images === 'object' ? (obj.images as Images) : {};
  return { notes: list as Note[], images };
}

// mutates notes and images; returns how many notes were added or updated
export function mergeBackup(notes: Note[], images: Images, backup: { notes: Note[]; images: Images }): number {
  for (const [id, url] of Object.entries(backup.images)) if (isSafeImage(id, url)) images[id] = url;
  let count = 0;
  for (const n of backup.notes) {
    const old = notes.find((x) => x.id === n.id);
    const item: Note = {
      id: n.id ?? uid(),
      text: n.text,
      updated: Number(n.updated) || Date.now(),
      pinned: !!n.pinned,
      type: n.type && n.type in FORMATS ? n.type : ('md' as NoteType),
      lang: typeof n.lang === 'string' ? n.lang : '',
      name: typeof n.name === 'string' ? n.name : '',
    };
    if (!old) {
      notes.push(item);
      count++;
    } else if (item.updated > old.updated) {
      Object.assign(old, item); // newer copy wins
      count++;
    }
  }
  return count;
}

export function buildBackup(kind: 'json' | 'txt' | 'md', notes: Note[], images: Images): { content: string; mime: string } {
  if (kind === 'json') return { content: JSON.stringify({ notes, images }, null, 2), mime: 'application/json' };
  if (kind === 'md') return { content: notes.map((n) => toMarkdown(n, images)).join(NOTE_BREAK), mime: 'text/markdown' };
  return {
    content: notes.map((n) => n.text.replace(/!\[([^\]]*)\]\(img:\w+\)/g, '[image: $1]')).join(NOTE_BREAK),
    mime: 'text/plain',
  };
}
