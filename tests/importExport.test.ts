import { describe, expect, it } from 'vitest';
import { NOTE_BREAK, acceptList, buildBackup, fileToNotes, mergeBackup, parseBackup } from '../src/importExport';
import type { Note } from '../src/types';

const png = 'data:image/png;base64,AA';
const n = (o: Partial<Note> = {}): Note => ({ id: 'a', text: 't', updated: 10, ...o });

describe('importExport', () => {
  it('fileToNotes', () => {
    expect(fileToNotes('a.txt', 'one' + NOTE_BREAK + 'two').map((x) => x.text)).toEqual(['one', 'two']);
    expect(fileToNotes('x.py', 'p')[0]).toEqual({ text: 'p', type: 'code', name: 'x.py', lang: 'python' });
    expect(fileToNotes('a.csv', 'a')[0]?.type).toBe('csv');
    expect(fileToNotes('a.tsv', 'a')[0]?.type).toBe('csv');
    expect(fileToNotes('a.html', 'a')[0]).toEqual({ text: 'a', type: 'html', name: 'a.html' });
    expect(fileToNotes('a.md', 'a')[0]).toEqual({ text: 'a', type: 'md' });
    expect(fileToNotes('Makefile', 'a')[0]).toEqual({ text: 'a', type: 'code', name: 'Makefile', lang: '' });
  });
  it('parseBackup', () => {
    expect(parseBackup('[{"text":"a"}]')?.notes).toHaveLength(1);
    expect(parseBackup('{"notes":[{"text":"a"}],"images":{"k":"x"}}')?.images).toEqual({ k: 'x' });
    expect(parseBackup('{"x":1}')).toBeNull();
    expect(parseBackup('[{"text":5}]')).toBeNull();
    expect(parseBackup('nope')).toBeNull();
  });
  it('rejects unsafe images', () => {
    const images = {};
    const b = parseBackup(JSON.stringify({ notes: [], images: { ok: png, 'a"b': png, bad: 'javascript:x' } }))!;
    mergeBackup([], images, b);
    expect(Object.keys(images)).toEqual(['ok']);
  });
  it('mergeBackup add, replace newer, skip older, sanitize', () => {
    const notes = [n({ updated: 10 })];
    const bk = (o: object) => parseBackup(JSON.stringify([{ text: 'x', ...o }]))!;
    expect(mergeBackup(notes, {}, bk({ id: 'a', updated: 5 }))).toBe(0);
    expect(notes[0]?.text).toBe('t');
    expect(
      mergeBackup(notes, {}, bk({ id: 'a', updated: 20, pinned: 1, type: 'code', lang: 'go', name: 'f.go' })),
    ).toBe(1);
    expect(notes[0]).toEqual({ id: 'a', text: 'x', updated: 20, pinned: true, type: 'code', lang: 'go', name: 'f.go' });
    expect(mergeBackup(notes, {}, bk({ id: 'b', updated: 1, type: 'bogus', lang: 3 }))).toBe(1);
    expect(notes[1]).toMatchObject({ id: 'b', type: 'md', lang: '', name: '', pinned: false });
  });
  it('mergeBackup sanitizes prototype-key types', () => {
    const notes: Note[] = [];
    mergeBackup(notes, {}, parseBackup('[{"text":"x","type":"toString"}]')!);
    expect(notes[0]?.type).toBe('md');
  });
  it('mergeBackup replaces a newer copy with the same numeric id', () => {
    const notes = [n({ id: 1733500000000, text: 'old', updated: 1 })];
    const backup = parseBackup(JSON.stringify([{ id: 1733500000000, text: 'new', updated: 2 }]))!;
    expect(mergeBackup(notes, {}, backup)).toBe(1);
    expect(notes[0]?.text).toBe('new');
  });
  it('buildBackup', () => {
    const notes = [n({ text: 'x ![pic](img:k)' }), n({ id: 'b', text: 'y' })];
    expect(buildBackup('txt', notes, { k: png })).toEqual({
      content: 'x [image: pic]' + NOTE_BREAK + 'y',
      mime: 'text/plain',
    });
    expect(buildBackup('md', notes, { k: png }).content).toContain(`![pic](${png})`);
    const j = buildBackup('json', notes, { k: png });
    expect(j.mime).toBe('application/json');
    expect(parseBackup(j.content)).toEqual({ notes, images: { k: png } });
  });
  it('acceptList', () => {
    const a = acceptList();
    for (const x of ['text/*', '.md', '.py', '.csv']) expect(a).toContain(x);
  });
});
