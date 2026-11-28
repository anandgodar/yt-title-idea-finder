import { STOPWORDS, TITLE_CASE_MINOR_WORDS } from './config';

/** trim → collapse whitespace → lowercase → NFC. */
export function normalize(input: string): string {
  return input.normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase().normalize('NFC');
}

const STOP = new Set<string>(STOPWORDS);

/** Topic words minus stopwords, deduped, in order. If every word is a stopword, all words count. */
export function mainTerms(topic: string): string[] {
  const words = dedupe(normalize(topic).split(' ').filter(Boolean));
  const terms = words.filter((w) => !STOP.has(w));
  return terms.length > 0 ? terms : words;
}

function dedupe(words: string[]): string[] {
  return [...new Set(words)];
}

const segmenter: Intl.Segmenter | null =
  typeof Intl !== 'undefined' && 'Segmenter' in Intl ? new Intl.Segmenter('en', { granularity: 'grapheme' }) : null;

/** Visible characters (grapheme clusters), with a code-point fallback (research R4). */
export function countGraphemes(text: string): number {
  if (segmenter) return Array.from(segmenter.segment(text)).length;
  return [...text.normalize('NFC')].length;
}

const MINOR = new Set<string>(TITLE_CASE_MINOR_WORDS);
const HAS_UPPER_OR_DIGIT = /[\p{Lu}\p{N}]/u;
const FIRST_LETTER = /\p{L}/u;
const EDGE_PUNCT = /^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu;

/**
 * Capitalize every word except minor words (unless first, or right after a colon).
 * Words that already contain an uppercase letter or a digit are kept as typed (DIY, $200, iPhone).
 */
export function toTitleCase(text: string): string {
  const words = text.split(' ');
  let startOfPhrase = true;
  return words
    .map((word) => {
      const isStart = startOfPhrase;
      startOfPhrase = /:$/.test(word);
      if (word === '' || HAS_UPPER_OR_DIGIT.test(word)) return word;
      const core = word.replace(EDGE_PUNCT, '').toLowerCase();
      if (!isStart && MINOR.has(core)) return word.toLowerCase();
      return word.replace(FIRST_LETTER, (c) => c.toUpperCase());
    })
    .join(' ');
}
