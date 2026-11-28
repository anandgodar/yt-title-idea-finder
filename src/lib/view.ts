import type { PatternId, TitleIdea } from './types';

export type SortMode = 'generated' | 'score-desc' | 'score-asc';

/** Returns a sorted copy. Ties are always broken by generated order (index ascending, FR-017). */
export function sortIdeas(ideas: readonly TitleIdea[], mode: SortMode): TitleIdea[] {
  const byIndex = (a: TitleIdea, b: TitleIdea) => a.index - b.index;
  const copy = [...ideas];
  switch (mode) {
    case 'generated':
      return copy.sort(byIndex);
    case 'score-desc':
      return copy.sort((a, b) => b.score.total - a.score.total || byIndex(a, b));
    case 'score-asc':
      return copy.sort((a, b) => a.score.total - b.score.total || byIndex(a, b));
  }
}

export function filterIdeas(ideas: readonly TitleIdea[], filter: PatternId | 'all'): TitleIdea[] {
  return filter === 'all' ? [...ideas] : ideas.filter((i) => i.pattern === filter);
}
