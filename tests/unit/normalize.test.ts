import { describe, expect, it } from 'vitest';
import { countGraphemes, mainTerms, normalize, toTitleCase } from '../../src/lib/normalize';

describe('normalize', () => {
  it('trims, collapses whitespace and lowercases', () => {
    expect(normalize('  Home   ESPRESSO\tfor\n beginners ')).toBe('home espresso for beginners');
  });
  it('applies NFC so decomposed and precomposed é are equal', () => {
    const decomposed = 'Café';
    const precomposed = 'Café';
    expect(normalize(decomposed)).toBe(normalize(precomposed));
    expect(normalize(decomposed)).toBe('café');
  });
});

describe('mainTerms', () => {
  it('drops stopwords, dedupes and keeps order', () => {
    expect(mainTerms('home espresso for beginners')).toEqual(['home', 'espresso']);
    expect(mainTerms('the chess and the chess openings')).toEqual(['chess', 'openings']);
  });
  it('returns all words when every word is a stopword', () => {
    expect(mainTerms('how to for beginners')).toEqual(['how', 'to', 'for', 'beginners']);
  });
  it('is never empty for a non-empty topic', () => {
    expect(mainTerms('$')).toEqual(['$']);
  });
});

describe('countGraphemes', () => {
  it('counts a skin-toned emoji as one character', () => {
    expect(countGraphemes('👍🏽')).toBe(1);
  });
  it('counts precomposed and decomposed é as one character', () => {
    expect(countGraphemes('é')).toBe(1);
    expect(countGraphemes('é')).toBe(1);
  });
  it('counts plain ASCII by length', () => {
    expect(countGraphemes('hello world')).toBe(11);
  });
});

describe('toTitleCase', () => {
  it('keeps minor words lowercase except the first word', () => {
    expect(toTitleCase('the best way to learn chess for beginners')).toBe('The Best Way to Learn Chess for Beginners');
    expect(toTitleCase('a guide to chess')).toBe('A Guide to Chess');
  });
  it('preserves words that already contain uppercase letters or digits', () => {
    expect(toTitleCase('DIY espresso under $200 on an iPhone')).toBe('DIY Espresso Under $200 on an iPhone');
  });
});
