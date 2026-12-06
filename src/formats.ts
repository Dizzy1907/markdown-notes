import { withImages } from './images';
import { title, typeOf } from './notes';
import type { Images, Note, NoteType } from './types';

// fence longer than any backtick run inside, so code containing ``` stays intact
export const fenced = (text: string, lang = ''): string => {
  const f = '`'.repeat(Math.max(3, ...(text.match(/`+/g) || []).map((s) => s.length + 1)));
  return `${f}${lang}\n${text.replace(/\n$/, '')}\n${f}\n`;
};

export function parseCSV(text: string): string[][] {
  text = text.replace(/\r\n?/g, '\n');
  const first = text.split('\n')[0]!;
  const d = [',', ';', '\t'].reduce((a, b) => (first.split(b).length > first.split(a).length ? b : a)); // guess delimiter
  const rows: string[][] = [[]];
  let f = '',
    q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!;
    if (q) {
      if (c === '"' && text[i + 1] === '"') {
        f += '"';
        i++;
      } else if (c === '"') q = false;
      else f += c;
    } else if (c === '"') q = true;
    else if (c === d) {
      rows.at(-1)!.push(f);
      f = '';
    } else if (c === '\n') {
      rows.at(-1)!.push(f);
      f = '';
      rows.push([]);
    } else f += c;
  }
  rows.at(-1)!.push(f);
  return rows.filter((r) => r.some((x) => x.trim()));
}

export const EXT_TYPE: Record<string, NoteType> = {
  md: 'md',
  markdown: 'md',
  mdown: 'md',
  mkd: 'md',
  txt: 'txt',
  text: 'txt',
  log: 'txt',
  rtf: 'txt',
  html: 'html',
  htm: 'html',
  csv: 'csv',
  tsv: 'csv',
};

// code file extension -> highlight.js language (anything else imports as code with auto-detect)
export const CODE: Record<string, string> = {
  js: 'javascript',
  mjs: 'javascript',
  cjs: 'javascript',
  jsx: 'javascript',
  ts: 'typescript',
  tsx: 'typescript',
  json: 'json',
  py: 'python',
  java: 'java',
  kt: 'kotlin',
  c: 'c',
  h: 'c',
  cpp: 'cpp',
  hpp: 'cpp',
  cs: 'csharp',
  go: 'go',
  rs: 'rust',
  rb: 'ruby',
  php: 'php',
  swift: 'swift',
  lua: 'lua',
  r: 'r',
  sh: 'bash',
  bash: 'bash',
  ps1: 'powershell',
  bat: 'dos',
  cmd: 'dos',
  css: 'css',
  scss: 'scss',
  less: 'less',
  xml: 'xml',
  svg: 'xml',
  vue: 'xml',
  svelte: 'xml',
  yaml: 'yaml',
  yml: 'yaml',
  toml: 'ini',
  ini: 'ini',
  cfg: 'ini',
  conf: 'ini',
  env: 'bash',
  sql: 'sql',
  tex: 'latex',
};

export const fileName = (n: Note): string =>
  title(n)
    .replace(/\.\w+$/, '')
    .replace(/[^\w-]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 50) || 'note';

export const extOf = (n: Note): string =>
  typeOf(n) !== 'code'
    ? typeOf(n)
    : n.name?.match(/\.(\w+)$/)?.[1] || Object.keys(CODE).find((k) => CODE[k] === n.lang) || 'txt';

// every format as markdown, for the .md download and .md backup
export const toMarkdown = (n: Note, images: Images): string =>
  (
    ({
      md: () => withImages(n.text, images),
      code: () => fenced(n.text, n.lang),
      csv: () => fenced(n.text, 'csv'),
    }) as Partial<Record<NoteType, () => string>>
  )[typeOf(n)]?.() ?? n.text;
