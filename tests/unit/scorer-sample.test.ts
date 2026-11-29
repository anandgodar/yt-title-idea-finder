// SC-008 (research R9 test 2): every pre-feature benchmark title, re-scored now, gets exactly the
// ScoreBreakdown it got before this feature (fixture captured before any template change).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { validateRequest } from '../../src/lib/request';
import { scoreTitle } from '../../src/lib/scorer';
import type { ScoreBreakdown } from '../../src/lib/types';

interface Sample {
  topic: string;
  keyword: string | null;
  text: string;
  score: ScoreBreakdown;
}

const SAMPLE: Sample[] = JSON.parse(readFileSync(join(__dirname, 'fixtures/scorer-sample.json'), 'utf8'));

describe('scorer re-score of the pre-feature benchmark titles', () => {
  it('holds the 200 benchmark titles', () => {
    expect(SAMPLE).toHaveLength(200);
  });

  it('gives every title the same ScoreBreakdown as before', () => {
    for (const s of SAMPLE) {
      const r = validateRequest({ topic: s.topic, keyword: s.keyword ?? undefined });
      if (!r.ok) throw new Error(r.error);
      expect(scoreTitle(s.text, r.request), s.text).toEqual(s.score);
    }
  });
});
