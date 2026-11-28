import { LIMITS, SEED_SEPARATOR } from './config';
import { mainTerms, normalize } from './normalize';
import { fnv1a32 } from './random';
import type { TitleRequest } from './types';

export type RequestError = 'topic-empty' | 'topic-too-long' | 'keyword-too-long';

export function validateRequest(raw: {
  topic: string;
  keyword?: string;
}): { ok: true; request: TitleRequest } | { ok: false; error: RequestError } {
  const topicRaw = raw.topic;
  const keywordRaw = raw.keyword ?? '';
  const topic = normalize(topicRaw);
  if (topic === '') return { ok: false, error: 'topic-empty' };
  if (topicRaw.length > LIMITS.topicMax) return { ok: false, error: 'topic-too-long' };
  if (keywordRaw.length > LIMITS.keywordMax) return { ok: false, error: 'keyword-too-long' };
  const normalizedKeyword = normalize(keywordRaw);
  const keyword = normalizedKeyword === '' ? null : normalizedKeyword;
  return {
    ok: true,
    request: {
      topicRaw,
      keywordRaw,
      topic,
      keyword,
      mainTerms: mainTerms(topic),
      seed: fnv1a32(topic + SEED_SEPARATOR + (keyword ?? '')),
    },
  };
}
