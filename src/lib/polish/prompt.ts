// Prompt, JSON schema and reply validation for optional AI polish (research R9).
import { PATTERNS } from '../config';
import { countGraphemes } from '../normalize';
import type { IdeaSet } from '../types';

export const MAX_POLISHED_GRAPHEMES = 120;

export const SYSTEM_PROMPT = `You rewrite YouTube video title ideas so they read more naturally and are more compelling.

You receive a topic, an optional target keyword, and a list of title ideas. Each idea has an integer id, a title pattern, and a title.

For every idea, return one rewritten title with the same id. Rules:
- Keep each title's pattern (an "Outcome + Constraint" title stays one, a "Versus" title still compares two things, a "Question" title stays a question, and so on).
- If the original title contains the target keyword, keep the keyword in the rewrite, word for word.
- Keep each title under 60 characters.
- Do not add clickbait, exaggeration, ALL-CAPS words or claims the original did not make.
- Use title case and plain, specific words.

Return exactly one entry per id you received, and no others.`;

/** Structured-output schema: `{ titles: [{ id: integer, title: string }] }`. */
export const REPLY_SCHEMA = {
  type: 'object',
  properties: {
    titles: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'integer' },
          title: { type: 'string' },
        },
        required: ['id', 'title'],
        additionalProperties: false,
      },
    },
  },
  required: ['titles'],
  additionalProperties: false,
} as const;

const PATTERN_LABEL = Object.fromEntries(PATTERNS.map((p) => [p.id, p.label])) as Record<string, string>;

/**
 * The only data sent to the model: topic, keyword and `{id, pattern, title}` per idea, where `id`
 * is the idea's integer index (0–19). The string TitleIdea.id never leaves the browser.
 */
export function buildUserMessage(set: IdeaSet): string {
  return JSON.stringify({
    topic: set.request.topic,
    keyword: set.request.keyword,
    items: set.ideas.map((idea) => ({ id: idea.index, pattern: PATTERN_LABEL[idea.pattern], title: idea.text })),
  });
}

export type ReplyValidation = { ok: true; titles: Map<number, string> } | { ok: false; detail: string };

/** The reply's ids must be exactly `sentIndexes`, each once; titles non-empty and ≤ 120 graphemes. */
export function validateReply(text: string, sentIndexes: number[]): ReplyValidation {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, detail: 'reply is not valid JSON' };
  }
  const titles = (parsed as { titles?: unknown } | null)?.titles;
  if (!Array.isArray(titles)) return { ok: false, detail: 'reply has no titles array' };
  if (titles.length !== sentIndexes.length) return { ok: false, detail: 'wrong number of titles' };

  const expected = new Set(sentIndexes);
  const out = new Map<number, string>();
  for (const item of titles) {
    const { id, title } = (item ?? {}) as { id?: unknown; title?: unknown };
    if (typeof id !== 'number' || !Number.isInteger(id)) return { ok: false, detail: 'non-integer id' };
    if (!expected.has(id)) return { ok: false, detail: 'unexpected id' };
    if (out.has(id)) return { ok: false, detail: 'duplicate id' };
    if (typeof title !== 'string') return { ok: false, detail: 'title is not a string' };
    const trimmed = title.trim().replace(/\s+/g, ' ');
    if (trimmed === '') return { ok: false, detail: 'empty title' };
    if (countGraphemes(trimmed) > MAX_POLISHED_GRAPHEMES) return { ok: false, detail: 'title too long' };
    out.set(id, trimmed);
  }
  return { ok: true, titles: out };
}
