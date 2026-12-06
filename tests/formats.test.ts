import { describe, expect, it } from 'vitest';
import { extOf, fenced, fileName, parseCSV, toMarkdown } from '../src/formats';
import type { Note } from '../src/types';

const n = (o: Partial<Note> = {}): Note => ({ id: 1, text: '', updated: 0, ...o });

describe('formats', () => {
  it('parseCSV handles quotes, CRLF and guessed delimiters', () => {
    expect(parseCSV('a,"b,""c"""\r\n1,2\n')).toEqual([
      ['a', 'b,"c"'],
      ['1', '2'],
    ]);
    expect(parseCSV('a;b\n1;2')).toEqual([
      ['a', 'b'],
      ['1', '2'],
    ]);
    expect(parseCSV('a\tb\n\n1\t2')).toEqual([
      ['a', 'b'],
      ['1', '2'],
    ]);
  });
  it('fenced', () => {
    expect(fenced('print(1)', 'python')).toBe('```python\nprint(1)\n```\n');
    expect(fenced('x ``` y').startsWith('````')).toBe(true);
  });
  it('extOf', () => {
    expect(extOf(n())).toBe('md');
    expect(extOf(n({ type: 'csv' }))).toBe('csv');
    expect(extOf(n({ type: 'code', name: 'x.py' }))).toBe('py');
    expect(extOf(n({ type: 'code', lang: 'go' }))).toBe('go');
    expect(extOf(n({ type: 'code', lang: '' }))).toBe('txt');
  });
  it('fileName', () => {
    expect(fileName(n({ text: '# My Note!' }))).toBe('My-Note');
  });
  it('toMarkdown fences csv', () => {
    expect(toMarkdown(n({ type: 'csv', text: 'a,b' }), {})).toBe('```csv\na,b\n```\n');
  });
});
