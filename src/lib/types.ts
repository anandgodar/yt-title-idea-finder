// Core domain types. Field names and shapes follow specs/001-title-idea-finder/data-model.md.
// No logic and no imports outside src/lib.

export type PatternId = 'outcome-constraint' | 'mistake-fix' | 'number-method' | 'versus' | 'question';

export interface TitlePattern {
  /** Stable machine id. */
  id: PatternId;
  /** Display and CSV label, e.g. "Mistake + Fix". */
  label: string;
  /** One-line help shown in the filter and the explanation. */
  description: string;
}

/** A fill-in template. `{slot}` placeholders are filled by the generator. */
export interface Template {
  /** e.g. `mf-3` */
  id: string;
  text: string;
}

export interface TitleRequest {
  topicRaw: string;
  keywordRaw: string;
  /** normalize(topicRaw); never empty. */
  topic: string;
  /** normalize(keywordRaw), or null when empty. */
  keyword: string | null;
  /** Topic words minus stopwords; never empty. */
  mainTerms: string[];
  /** fnv1a32(topic + '␟' + (keyword ?? '')), unsigned 32-bit. */
  seed: number;
}

export type ComponentId = 'curiosity' | 'clarity' | 'length' | 'powerWords' | 'keywordMatch';

export interface Check {
  /** e.g. `curiosity.number`, `clarity.noFiller` */
  id: string;
  label: string;
  passed: boolean;
  /** 20 if passed, else 0. */
  points: number;
  detail: string;
}

export interface ComponentScore {
  id: ComponentId;
  label: string;
  /** Integer 0–100. */
  value: number;
  /** Plain-language rule, from config. */
  rule: string;
  /** Title-specific sentences. */
  evidence: string[];
  /** Present for curiosity and clarity (5 each). */
  checks?: Check[];
  /** Power words found (distinct, as they appear in the title). */
  matches?: string[];
}

export interface ScoreBreakdown {
  /** Integer 0–100: round(Σ wᵢ·sᵢ / Σ wᵢ). */
  total: number;
  components: Record<ComponentId, ComponentScore>;
  weights: Record<ComponentId, number>;
  /** Human-readable working, e.g. `(80 + 100 + 100 + 60 + 80) / 5 = 84`. */
  formula: string;
  /** Grapheme count. */
  characters: number;
  /** characters ≥ 60. */
  overLength: boolean;
}

export interface TitleIdea {
  /** `${seed.toString(36)}-${index}`; stable React key. Never sent to the model. */
  id: string;
  /** 0–19 position in generated order; also the integer wire id for AI polish. */
  index: number;
  /** Display title; the exact string copied and exported. */
  text: string;
  pattern: PatternId;
  templateId: string;
  /** The template used a `{keyword}` slot filled with the real keyword. */
  hasKeyword: boolean;
  /** true only for AI-polished ideas. */
  polished: boolean;
  score: ScoreBreakdown;
}

export interface IdeaSet {
  request: TitleRequest;
  /** Generated order. */
  ideas: TitleIdea[];
  source: 'rules' | 'ai-polish';
}
