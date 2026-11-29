import { SLOT_WORDS } from '../../../src/lib/config';
import type { PatternId } from '../../../src/lib/types';

const OUTCOME_WORDS = [
  'master', 'better', 'faster', 'results', 'success', 'improve', 'level up', 'like a pro', 'fix', 'works', 'wins',
  'progress', 'finally',
];
/** Limit phrases a filled title can carry: the constraint and timeframe slot words. */
const LIMIT_PHRASES = [...SLOT_WORDS.constraint, ...SLOT_WORDS.timeframe].map((w) => w.toLowerCase());

/**
 * The defining marker of each pattern (contracts/template-syntax.md § Authoring checklist).
 * Works on template text (with `{slots}`) and on generated titles.
 */
export function hasPatternMarker(pattern: PatternId, text: string): boolean {
  const lower = text.toLowerCase();
  const word = (w: string) => new RegExp(`(^|[^\\p{L}])${w}([^\\p{L}]|$)`, 'u').test(lower);
  switch (pattern) {
    case 'versus':
      return word('vs') || word('or');
    case 'question':
      return text.trim().endsWith('?');
    case 'number-method':
      return /\{number\}/.test(text) || /\d/.test(text);
    case 'mistake-fix':
      return ['mistake', 'mistakes', 'fix', 'stop', 'wrong'].some(word);
    case 'outcome-constraint': {
      const outcome = OUTCOME_WORDS.some(word);
      const limit =
        /\{(constraint|timeframe)\}/.test(text) ||
        ['without', 'in', 'on'].some(word) ||
        LIMIT_PHRASES.some((p) => lower.includes(p));
      return outcome && limit;
    }
  }
}
