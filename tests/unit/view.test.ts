import { describe, expect, it } from 'vitest';
import { PATTERNS } from '../../src/lib/config';
import { generateIdeas } from '../../src/lib/generator';
import { validateRequest } from '../../src/lib/request';
import type { TitleIdea } from '../../src/lib/types';
import { filterIdeas, sortIdeas, type SortMode } from '../../src/lib/view';

function ideasFor(topic: string, keyword?: string): TitleIdea[] {
  const r = validateRequest({ topic, keyword });
  if (!r.ok) throw new Error(r.error);
  return generateIdeas(r.request).ideas;
}

/** Fixture with deliberate ties: totals by index. */
function fixture(totals: number[]): TitleIdea[] {
  const base = ideasFor('chess');
  return totals.map((total, index) => ({ ...base[index]!, index, id: `x-${index}`, score: { ...base[index]!.score, total } }));
}

describe('sortIdeas', () => {
  const tied = fixture([50, 70, 50, 90, 70, 50]);

  it("'generated' orders by index", () => {
    const shuffled = [tied[3]!, tied[0]!, tied[5]!, tied[1]!, tied[4]!, tied[2]!];
    expect(sortIdeas(shuffled, 'generated').map((i) => i.index)).toEqual([0, 1, 2, 3, 4, 5]);
  });

  it("'score-desc' sorts high to low with ties by index ascending", () => {
    expect(sortIdeas(tied, 'score-desc').map((i) => i.index)).toEqual([3, 1, 4, 0, 2, 5]);
  });

  it("'score-asc' sorts low to high with ties by index ascending", () => {
    expect(sortIdeas(tied, 'score-asc').map((i) => i.index)).toEqual([0, 2, 5, 1, 4, 3]);
  });

  it('does not mutate its input', () => {
    const input = [...tied].reverse();
    const snapshot = [...input];
    sortIdeas(input, 'score-desc');
    expect(input).toEqual(snapshot);
  });
});

describe('filterIdeas', () => {
  const ideas = ideasFor('home espresso for beginners', 'espresso machine');

  it.each(PATTERNS.map((p) => [p.id]))('returns exactly 4 for %s', (pattern) => {
    const f = filterIdeas(ideas, pattern);
    expect(f).toHaveLength(4);
    expect(f.every((i) => i.pattern === pattern)).toBe(true);
  });

  it("returns all 20 for 'all'", () => {
    expect(filterIdeas(ideas, 'all')).toHaveLength(20);
  });

  it('commutes with sorting (FR-019)', () => {
    const modes: SortMode[] = ['generated', 'score-desc', 'score-asc'];
    for (const s of modes) {
      for (const f of ['all', ...PATTERNS.map((p) => p.id)] as const) {
        expect(sortIdeas(filterIdeas(ideas, f), s)).toEqual(filterIdeas(sortIdeas(ideas, s), f));
      }
    }
  });
});
