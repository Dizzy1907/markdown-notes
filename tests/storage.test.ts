import { describe, expect, it } from 'vitest';
import { KEYS, loadImages, loadNotes, store, type KV } from '../src/storage';
import { WELCOME } from '../src/notes';

// Map-backed fake of the localStorage methods the storage layer uses
const fakeKV = (init: Record<string, string> = {}): KV & { data: Map<string, string> } => {
  const data = new Map(Object.entries(init));
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => {
      data.set(k, String(v));
    },
  };
};

describe('storage', () => {
  it('keys match v1 localStorage keys', () => {
    expect(KEYS).toEqual({
      notes: 'md-notes',
      images: 'md-images',
      theme: 'md-theme',
      view: 'md-view',
      split: 'md-split',
    });
  });

  it('loads v1 data, keeping numeric ids and filling updated', () => {
    const kv = fakeKV({ [KEYS.notes]: '[{"id":1733500000000,"text":"# Old"}]' });
    const notes = loadNotes(kv);
    expect(notes).toHaveLength(1);
    expect(notes[0]!.id).toBe(1733500000000);
    expect(typeof notes[0]!.updated).toBe('number');
    expect(notes[0]!.text).toBe('# Old');
  });

  it('corrupt data is backed up and replaced by the welcome note', () => {
    const kv = fakeKV({ [KEYS.notes]: '{oops' });
    const notes = loadNotes(kv);
    expect(kv.data.get('md-notes-corrupt')).toBe('{oops');
    expect(notes).toHaveLength(1);
    expect(notes[0]!.text).toBe(WELCOME);
  });

  it('empty storage gives exactly one welcome note', () => {
    const notes = loadNotes(fakeKV());
    expect(notes).toHaveLength(1);
    expect(notes[0]!.text).toBe(WELCOME);
  });

  it('store returns false on quota error without throwing', () => {
    const kv: KV = {
      getItem: () => null,
      setItem: () => {
        throw new DOMException('', 'QuotaExceededError');
      },
    };
    expect(store(kv, 'md-notes', [])).toBe(false);
  });

  it('store writes JSON and returns true on success', () => {
    const kv = fakeKV();
    expect(store(kv, 'md-theme', { a: 1 })).toBe(true);
    expect(kv.data.get('md-theme')).toBe('{"a":1}');
  });

  it('loadImages with broken JSON gives {}', () => {
    expect(loadImages(fakeKV({ [KEYS.images]: '{nope' }))).toEqual({});
  });

  it('loadImages with no stored value gives {}', () => {
    expect(loadImages(fakeKV())).toEqual({});
  });

  it('loadImages returns stored images', () => {
    expect(loadImages(fakeKV({ [KEYS.images]: '{"k1":"data:image/png;base64,AA"}' }))).toEqual({
      k1: 'data:image/png;base64,AA',
    });
  });
});
