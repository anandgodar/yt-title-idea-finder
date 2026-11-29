// Deterministic template-based generator (research R3; grammar-aware slots from
// specs/002-better-title-templates contracts/template-syntax.md). One PRNG, consumed in a fixed order.
import { DUPLICATE_RETRIES, LENGTH, PATTERNS, SLOT_WORDS, TEMPLATES } from './config';
import { agree, analyzePhrase, renderPhrase } from './grammar';
import { countGraphemes, toTitleCase } from './normalize';
import { mulberry32, pick, shuffle, type Prng } from './random';
import { scoreTitle } from './scorer';
import type { IdeaSet, PatternId, PhraseInfo, Template, TitleIdea, TitleRequest } from './types';

const IDEAS_PER_PATTERN = 4;
const PLACEHOLDER = /\{([^{}]+)\}/g;

type SlotName = keyof typeof SLOT_WORDS;
type SubjectKind = 'topic' | 'keyword';

interface Draft {
  text: string;
  templateId: string;
  hasKeyword: boolean;
}

/** The subject phrases of one request, analysed once. */
interface Subjects {
  topic: PhraseInfo;
  /** The keyword, or the full topic when no keyword was given (research R4). */
  keyword: PhraseInfo;
}

/** Which subject a template uses: the first `topic`/`keyword` slot in its text. */
export function subjectOf(t: Template): SubjectKind {
  for (const [, inner] of t.text.matchAll(PLACEHOLDER)) {
    const name = inner!.includes(':') ? inner!.split(':')[1] : inner;
    if (name === 'topic' || name === 'keyword') return name;
  }
  return 'topic';
}

function usable(t: Template, subjects: Subjects): boolean {
  if (!t.avoid || t.avoid.length === 0) return true;
  const traits = subjects[subjectOf(t)].traits;
  return !t.avoid.some((a) => traits.includes(a));
}

function fillTemplate(template: Template, subjects: Subjects, rng: Prng): string {
  const subject = subjects[subjectOf(template)];
  const filled = template.text.replace(PLACEHOLDER, (_whole, inner: string) => {
    if (inner.includes('|')) {
      const [singular, plural] = inner.split('|') as [string, string];
      return agree(subject, singular, plural);
    }
    if (inner.includes(':')) {
      const [form, name] = inner.split(':') as ['a' | 'the', SubjectKind];
      return renderPhrase(subjects[name], form);
    }
    if (inner === 'topic' || inner === 'keyword') return renderPhrase(subjects[inner], 'bare');
    return pick(rng, SLOT_WORDS[inner as SlotName]);
  });
  return toTitleCase(filled.replace(/\s+/g, ' ').trim());
}

interface Attempt {
  /** A unique draft in the ideal length range (30–59 characters). */
  ok: Draft | null;
  /** The longest unique draft under the ideal range, if no attempt reached it. */
  short: { draft: Draft; length: number } | null;
  /** The shortest unique draft at or over the guideline, if every attempt was over. */
  over: { draft: Draft; length: number } | null;
}

/**
 * Draws from `template` up to DUPLICATE_RETRIES times. A duplicate is redrawn. A draft outside the
 * ideal 30–59 range is a soft failure: it is redrawn too, and the best one is remembered (R5) —
 * the longest draft under 30, or the shortest of 60 or more.
 */
function attempt(template: Template, request: TitleRequest, subjects: Subjects, rng: Prng, seen: Set<string>): Attempt {
  const hasKeyword = request.keyword !== null && subjectOf(template) === 'keyword';
  let short: Attempt['short'] = null;
  let over: Attempt['over'] = null;
  for (let i = 0; i < DUPLICATE_RETRIES; i++) {
    const text = fillTemplate(template, subjects, rng);
    if (seen.has(text.toLowerCase())) continue;
    const draft = { text, templateId: template.id, hasKeyword };
    const length = countGraphemes(text);
    if (length >= LENGTH.overLimit) {
      if (!over || length < over.length) over = { draft, length };
    } else if (length < LENGTH.idealMin) {
      if (!short || length > short.length) short = { draft, length };
    } else {
      return { ok: draft, short: null, over: null };
    }
  }
  return { ok: null, short, over };
}

function draftsForPattern(
  pattern: PatternId,
  request: TitleRequest,
  subjects: Subjects,
  rng: Prng,
  seen: Set<string>,
): Draft[] {
  const compatible = TEMPLATES[pattern].filter((t) => usable(t, subjects));
  const order = shuffle<Template>(rng, compatible);
  // Each planned slot names the pool it draws from; it falls back to the other pool. Within the
  // pools, the first template giving a unique title of 30–59 characters wins. Otherwise the longest
  // draft under 30 is used (a very short topic), and only then the shortest draft of 60 or more
  // (only when the topic itself is that long).
  const isKw = (t: Template) => subjectOf(t) === 'keyword';
  const pools: Template[][] =
    request.keyword !== null ? [order.filter(isKw), order.filter((t) => !isKw(t))] : [order];
  const plan = request.keyword !== null ? [0, 1, 0, 1] : [0, 0, 0, 0];

  const drafts: Draft[] = [];
  for (const poolIndex of plan) {
    type Fallback = { draft: Draft; length: number; pool: Template[]; index: number };
    let chosen: { draft: Draft; pool: Template[]; index: number } | null = null;
    let shortFallback: Fallback | null = null;
    let overFallback: Fallback | null = null;
    const candidates = [pools[poolIndex]!, ...pools.filter((_, i) => i !== poolIndex)];
    for (const pool of candidates) {
      for (let index = 0; index < pool.length && !chosen; index++) {
        const a = attempt(pool[index]!, request, subjects, rng, seen);
        if (a.ok) chosen = { draft: a.ok, pool, index };
        if (a.short && (!shortFallback || a.short.length > shortFallback.length)) shortFallback = { ...a.short, pool, index };
        if (a.over && (!overFallback || a.over.length < overFallback.length)) overFallback = { ...a.over, pool, index };
      }
      if (chosen) break;
    }
    const pickd = chosen ?? shortFallback ?? overFallback;
    if (!pickd) throw new Error(`generateIdeas: ran out of templates for ${pattern}`);
    pickd.pool.splice(pickd.index, 1);
    seen.add(pickd.draft.text.toLowerCase());
    drafts.push(pickd.draft);
  }
  return drafts;
}

export function generateIdeas(request: TitleRequest): IdeaSet {
  const rng = mulberry32(request.seed);
  const seen = new Set<string>();
  const topic = analyzePhrase(request.topic);
  const subjects: Subjects = { topic, keyword: request.keyword !== null ? analyzePhrase(request.keyword) : topic };
  const byPattern = PATTERNS.map((p) => draftsForPattern(p.id, request, subjects, rng, seen));

  const ideas: TitleIdea[] = [];
  for (let round = 0; round < IDEAS_PER_PATTERN; round++) {
    PATTERNS.forEach((p, pi) => {
      const d = byPattern[pi]![round]!;
      const index = ideas.length;
      ideas.push({
        id: `${request.seed.toString(36)}-${index}`,
        index,
        text: d.text,
        pattern: p.id,
        templateId: d.templateId,
        hasKeyword: d.hasKeyword,
        polished: false,
        score: scoreTitle(d.text, request),
      });
    });
  }
  return { request, ideas, source: 'rules' };
}
