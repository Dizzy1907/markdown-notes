import type { Note, NoteType } from './types';

export const FORMATS: Record<NoteType, string> = {
  md: 'Markdown',
  txt: 'Plain text',
  code: 'Code',
  html: 'HTML',
  csv: 'CSV table',
};

export const uid = (): string => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

export const WELCOME: string =
  '# Welcome\n\nWrite **markdown** on the left. #start\n\n- [x] Notes save in your browser\n- [ ] Add `#tags` anywhere, filter them in the sidebar\n- [ ] Press **Ctrl+K** to search, **Alt+N** for a new note\n- [ ] Switch a note to plain text, code, HTML or CSV with the menu at top left\n\n```js\nconsole.log("code gets colors");\n```\n\n> Use **Backup** often. Clearing browser data deletes notes.';

// old notes have no type: markdown
export const typeOf = (n: Note): NoteType => (n.type && Object.hasOwn(FORMATS, n.type) ? n.type : 'md');

export const title = (n: Note): string =>
  n.name ||
  n.text
    .split('\n')[0]!
    .replace(/^#+\s*/, '')
    .trim() ||
  'Untitled';

// shortcut: also matches #words inside code blocks, fine for notes
export const tagsOf = (text: string): string[] => [
  ...new Set([...text.matchAll(/(?:^|\s)#([\w-]+)/g)].map((m) => m[1]!.toLowerCase())),
];

// no #include tags from C code
export const noteTags = (n: Note): string[] => (['md', 'txt'].includes(typeOf(n)) ? tagsOf(n.text) : []);

const TASK = /^(\s*(?:[-*+]|\d+[.)])\s+)\[([ xX])\]/gm;
// shortcut: counts task-like lines inside code blocks too, so a click could tick the wrong box there
export const toggleTask = (text: string, i: number): string => {
  let k = 0;
  return text.replace(TASK, (m, pre: string, mark: string) => (k++ === i ? `${pre}[${mark === ' ' ? 'x' : ' '}]` : m));
};

export const visible = (notes: Note[], query: string, tag: string | null): Note[] => {
  const q = query.toLowerCase();
  return notes
    .filter((n) => (!q || n.text.toLowerCase().includes(q)) && (!tag || noteTags(n).includes(tag)))
    .sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || b.updated - a.updated);
};
