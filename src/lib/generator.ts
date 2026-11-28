// Deterministic template-based generator (research R3). One PRNG, consumed in a fixed order.
import { DUPLICATE_RETRIES, PATTERNS, SLOT_WORDS, TEMPLATES } from './config';
import { toTitleCase } from './normalize';
import { mulberry32, pick, shuffle, type Prng } from './random';
import { scoreTitle } from './scorer';
import type { IdeaSet, PatternId, Template, TitleIdea, TitleRequest } from './types';

const IDEAS_PER_PATTERN = 4;
const KEYWORD_SLOT = '{keyword}';

type SlotName = keyof typeof SLOT_WORDS;

interface Draft {
  text: string;
  templateId: string;
  hasKeyword: boolean;
}

function hasKeywordSlot(t: Template): boolean {
  return t.text.includes(KEYWORD_SLOT);
}

function fillTemplate(template: Template, request: TitleRequest, rng: Prng): string {
  const filled = template.text.replace(/\{(\w+)\}/g, (_whole, slot: string) => {
    if (slot === 'topic') return request.topic;
    if (slot === 'keyword') return request.keyword ?? request.mainTerms.join(' ');
    return pick(rng, SLOT_WORDS[slot as SlotName]);
  });
  return toTitleCase(filled.replace(/\s+/g, ' ').trim());
}

/**
 * Draws a unique title from `template`, re-drawing slots up to DUPLICATE_RETRIES times.
 * Returns null if every attempt duplicates an existing title.
 */
function draw(template: Template, request: TitleRequest, rng: Prng, seen: Set<string>): Draft | null {
  for (let attempt = 0; attempt < DUPLICATE_RETRIES; attempt++) {
    const text = fillTemplate(template, request, rng);
    const key = text.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      return { text, templateId: template.id, hasKeyword: request.keyword !== null && hasKeywordSlot(template) };
    }
  }
  return null;
}

function draftsForPattern(pattern: PatternId, request: TitleRequest, rng: Prng, seen: Set<string>): Draft[] {
  const order = shuffle<Template>(rng, TEMPLATES[pattern]);
  // Each planned slot names the pool it draws from; on failure it falls back to the next unused
  // template from the same pool, then from any pool.
  const pools: Template[][] =
    request.keyword !== null ? [order.filter(hasKeywordSlot), order.filter((t) => !hasKeywordSlot(t))] : [order];
  const plan = request.keyword !== null ? [0, 1, 0, 1] : [0, 0, 0, 0];

  const drafts: Draft[] = [];
  for (const poolIndex of plan) {
    let draft: Draft | null = null;
    const candidates = () => [pools[poolIndex]!, ...pools.filter((_, i) => i !== poolIndex)];
    for (const pool of candidates()) {
      while (!draft && pool.length > 0) draft = draw(pool.shift()!, request, rng, seen);
      if (draft) break;
    }
    if (!draft) throw new Error(`generateIdeas: ran out of templates for ${pattern}`);
    drafts.push(draft);
  }
  return drafts;
}

export function generateIdeas(request: TitleRequest): IdeaSet {
  const rng = mulberry32(request.seed);
  const seen = new Set<string>();
  const byPattern = PATTERNS.map((p) => draftsForPattern(p.id, request, rng, seen));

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
