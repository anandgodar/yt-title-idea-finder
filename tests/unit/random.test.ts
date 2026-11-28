import { describe, expect, it } from 'vitest';
import { fnv1a32, mulberry32, pick, shuffle } from '../../src/lib/random';

describe('fnv1a32 (golden vectors, UTF-8 bytes)', () => {
  it('matches the FNV-1a 32 offset basis for the empty string', () => {
    expect(fnv1a32('')).toBe(0x811c9dc5);
  });
  it('matches published ASCII vectors', () => {
    expect(fnv1a32('a')).toBe(0xe40c292c);
    expect(fnv1a32('foobar')).toBe(0xbf9cf968);
  });
  it('hashes accented letters over UTF-8 bytes', () => {
    expect(fnv1a32('é')).toBe(0x1e9de8c1);
    expect(fnv1a32('café')).toBe(0xa82b5049);
  });
  it('hashes emoji over UTF-8 bytes', () => {
    expect(fnv1a32('chess 👍🏽')).toBe(0xb4e47533);
  });
  it('returns an unsigned 32-bit integer', () => {
    for (const s of ['', 'x', 'home espresso for beginners␟', '🎉🎉🎉']) {
      const h = fnv1a32(s);
      expect(Number.isInteger(h)).toBe(true);
      expect(h).toBeGreaterThanOrEqual(0);
      expect(h).toBeLessThanOrEqual(0xffffffff);
    }
  });
});

describe('mulberry32 (pinned outputs)', () => {
  it.each([
    [0, [0.26642920868471265, 0.0003297457005828619, 0.2232720274478197]],
    [1, [0.6270739405881613, 0.002735721180215478, 0.5274470399599522]],
    [42, [0.6011037519201636, 0.44829055899754167, 0.8524657934904099]],
  ])('seed %i produces the pinned sequence', (seed, expected) => {
    const rng = mulberry32(seed);
    expect([rng(), rng(), rng()]).toEqual(expected);
  });
  it('stays within [0, 1)', () => {
    const rng = mulberry32(123456789);
    for (let i = 0; i < 1000; i++) {
      const v = rng();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
});

describe('pick and shuffle', () => {
  const items = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;

  it('pick is deterministic for the same seed', () => {
    const a = mulberry32(7);
    const b = mulberry32(7);
    const seqA = Array.from({ length: 10 }, () => pick(a, items));
    const seqB = Array.from({ length: 10 }, () => pick(b, items));
    expect(seqA).toEqual(seqB);
    for (const v of seqA) expect(items).toContain(v);
  });

  it('shuffle is deterministic, returns a copy and is a permutation', () => {
    const input = [...items];
    const s1 = shuffle(mulberry32(99), input);
    const s2 = shuffle(mulberry32(99), input);
    expect(s1).toEqual(s2);
    expect(s1).not.toBe(input);
    expect(input).toEqual([...items]);
    expect([...s1].sort()).toEqual([...items].sort());
  });
});
