import { describe, expect, it } from 'vitest';
import { tagsOf, noteTags, title, toggleTask, typeOf, visible } from '../src/notes';
import type { Note } from '../src/types';

const n = (o: Partial<Note> = {}): Note => ({ id: 1, text: '', updated: 0, ...o });

describe('notes', () => {
  it('typeOf defaults to md', () => {
    expect(typeOf(n())).toBe('md');
    expect(typeOf(n({ type: 'bogus' as never }))).toBe('md');
    expect(typeOf(n({ type: 'csv' }))).toBe('csv');
    expect(typeOf(n({ type: 'constructor' as never }))).toBe('md');
  });
  it('title', () => {
    expect(title(n({ text: '## Hello\nbody' }))).toBe('Hello');
    expect(title(n({ text: 'x', name: 'a.py' }))).toBe('a.py');
    expect(title(n({ text: '  \n' }))).toBe('Untitled');
  });
  it('tagsOf', () => {
    expect(tagsOf('# Head\nhi #Work and #work #a-b')).toEqual(['work', 'a-b']);
    expect(tagsOf('```\n#incode\n```')).toEqual(['incode']); // preserved quirk
  });
  it('noteTags skips code notes', () => {
    expect(noteTags(n({ type: 'code', text: '#include <x>' }))).toEqual([]);
    expect(noteTags(n({ type: 'txt', text: '#a' }))).toEqual(['a']);
  });
  it('toggleTask', () => {
    expect(toggleTask('- [ ] a\n* [x] b\n1. [ ] c', 1)).toBe('- [ ] a\n* [ ] b\n1. [ ] c');
    expect(toggleTask('- [ ] a', 0)).toBe('- [x] a');
  });
  it('visible sorts pinned first then newest, filters', () => {
    const a = n({ id: 'a', text: 'Apple #x', updated: 1 });
    const b = n({ id: 'b', text: 'banana', updated: 3 });
    const c = n({ id: 'c', text: 'cherry', updated: 2, pinned: true });
    expect(visible([a, b, c], '', null).map((x) => x.id)).toEqual(['c', 'b', 'a']);
    expect(visible([a, b, c], 'APPLE', null).map((x) => x.id)).toEqual(['a']);
    expect(visible([a, b, c], '', 'x').map((x) => x.id)).toEqual(['a']);
  });
});
