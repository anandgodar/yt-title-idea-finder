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

/**
 * Grammatical traits of a subject phrase (specs/002-better-title-templates/data-model.md).
 * Exactly one of singular, plural or uncountable applies; the others are optional flags.
 */
export type TopicTrait =
  | 'singular'
  | 'plural'
  | 'uncountable'
  | 'verbPhrase'
  | 'postModified'
  | 'long'
  /** Uncountable substance or thing ("coffee", "news", "glass"), not an activity or field ("chess", "yoga"). */
  | 'mass'
  /** Opens with the user's own possessive or demonstrative ("my first marathon", "these shoes"). */
  | 'determined'
  /** Not a noun phrase: a question clause ("why sourdough fails"), a bare "how to", or function words only. */
  | 'clause'
  /**
   * A single word, singular by form, whose countability is unknown: often a name or a mass noun
   * ("python", "excel", "golf"). It takes no added article ("Is Python…", never "Is a Python…").
   */
  | 'unknownCount'
  /** Opens with a superlative or ranking word ("best camera for vlogging", "top budget phones"). */
  | 'superlative'
  /** Heads on people or animals ("kids", "dogs"): no buying or "Master …" framing. */
  | 'animate'
  /** Heads on something that cannot be bought ("news", "history", "advice"): no price comparison. */
  | 'intangible'
  /**
   * An uncountable noun phrase naming an activity, skill or field ("chess", "video editing",
   * "budget travel"), not a thing: it is done, not bought, so no price comparison.
   */
  | 'activity'
  /**
   * A typed "the" before a head that is not a known common noun: a fixed name ("the beatles", "the
   * big apple"). It always keeps its own article ("The Beatles: …") and takes no possessive, added
   * modifier, price comparison or "Master …" object.
   */
  | 'fixedName';

/** Output of `analyzePhrase()` in grammar.ts. */
export interface PhraseInfo {
  /** The normalized phrase as given. */
  raw: string;
  /** `raw` without a leading article; the gerund form for verb phrases ("learning piano"). Never empty. */
  core: string;
  leadingArticle: 'the' | 'a' | 'an' | null;
  /** Last word before the first preposition, or the last word. */
  head: string;
  number: 'singular' | 'plural' | 'uncountable';
  /** `core` opens with a vowel sound (takes "an"). */
  vowelSound: boolean;
  /** `number` plus whichever flags apply; sorted, no duplicates. */
  traits: TopicTrait[];
}

/**
 * A fill-in template. `{slot}` placeholders are filled by the generator; the slot syntax is in
 * specs/002-better-title-templates/contracts/template-syntax.md.
 */
export interface Template {
  /** e.g. `mf-3` */
  id: string;
  text: string;
  /** The template is not used when its subject phrase has any of these traits (FR-002). */
  readonly avoid?: readonly TopicTrait[];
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
