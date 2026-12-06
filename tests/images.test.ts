import { describe, expect, it } from 'vitest';
import { isSafeImage, unusedImageIds, withImages } from '../src/images';

describe('images', () => {
  const png = 'data:image/png;base64,AA';
  it('withImages swaps known ids only', () => {
    expect(withImages('![a](img:k1)', { k1: png })).toBe(`![a](${png})`);
    expect(withImages('![a](img:zz)', { k1: png })).toBe('![a](img:zz)');
  });
  it('withImages ignores prototype keys', () => {
    expect(withImages('![a](img:constructor)', {})).toBe('![a](img:constructor)');
  });
  it('unusedImageIds', () => {
    expect(unusedImageIds([{ id: 1, text: 'img:k1', updated: 0 }], { k1: png, k2: png })).toEqual(['k2']);
  });
  it('isSafeImage', () => {
    expect(isSafeImage('k1', 'data:image/webp;base64,x')).toBe(true);
    expect(isSafeImage('a"b', png)).toBe(false);
    expect(isSafeImage('k1', 'javascript:alert(1)')).toBe(false);
    expect(isSafeImage('k1', 5)).toBe(false);
  });
});
