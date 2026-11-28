import { describe, expect, it } from 'vitest';
import { validateRequest } from '../../src/lib/request';

describe('validateRequest', () => {
  it('rejects an empty or whitespace-only topic', () => {
    expect(validateRequest({ topic: '' })).toEqual({ ok: false, error: 'topic-empty' });
    expect(validateRequest({ topic: '   ' })).toEqual({ ok: false, error: 'topic-empty' });
  });
  it('rejects a topic over 100 characters', () => {
    expect(validateRequest({ topic: 'a'.repeat(101) })).toEqual({ ok: false, error: 'topic-too-long' });
    expect(validateRequest({ topic: 'a'.repeat(100) }).ok).toBe(true);
  });
  it('rejects a keyword over 60 characters', () => {
    expect(validateRequest({ topic: 'chess', keyword: 'k'.repeat(61) })).toEqual({ ok: false, error: 'keyword-too-long' });
    expect(validateRequest({ topic: 'chess', keyword: 'k'.repeat(60) }).ok).toBe(true);
  });
  it('treats an empty keyword as null', () => {
    const r = validateRequest({ topic: 'chess', keyword: '   ' });
    expect(r.ok && r.request.keyword).toBe(null);
    const r2 = validateRequest({ topic: 'chess' });
    expect(r2.ok && r2.request.keyword).toBe(null);
  });
  it('gives identical topic, keyword and seed for inputs differing only in case and whitespace', () => {
    const a = validateRequest({ topic: '  Home   ESPRESSO ', keyword: ' Espresso  Machine' });
    const b = validateRequest({ topic: 'home espresso', keyword: 'espresso machine' });
    if (!a.ok || !b.ok) throw new Error('expected valid requests');
    expect(a.request.topic).toBe('home espresso');
    expect(a.request.topic).toBe(b.request.topic);
    expect(a.request.keyword).toBe(b.request.keyword);
    expect(a.request.seed).toBe(b.request.seed);
    expect(a.request.mainTerms).toEqual(['home', 'espresso']);
  });
  it('keeps raw input and derives the seed from topic and keyword', () => {
    const a = validateRequest({ topic: 'chess' });
    const b = validateRequest({ topic: 'chess', keyword: 'openings' });
    if (!a.ok || !b.ok) throw new Error('expected valid requests');
    expect(a.request.topicRaw).toBe('chess');
    expect(a.request.seed).not.toBe(b.request.seed);
  });
});
