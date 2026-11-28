// Optional AI polish: the ONLY module with network access (constitution Principle II).
// Depends on the core (scorer), never the reverse. Loads the SDK lazily; never throws.
import type Anthropic from '@anthropic-ai/sdk';
import { scoreTitle } from '../scorer';
import type { IdeaSet, TitleIdea } from '../types';
import { buildUserMessage, REPLY_SCHEMA, SYSTEM_PROMPT, validateReply } from './prompt';

export const DEFAULT_MODEL = 'claude-haiku-5-5';

const MAX_TOKENS = 2048;
const TIMEOUT_MS = 15_000;
const MAX_RETRIES = 1;

export type PolishFailureReason =
  | 'no-key'
  | 'offline'
  | 'auth'
  | 'rate-limit'
  | 'timeout'
  | 'refusal'
  | 'invalid-output'
  | 'api-error'
  | 'aborted';

export type PolishResult = { ok: true; set: IdeaSet } | { ok: false; reason: PolishFailureReason; message: string };

/** Short, key-free explanations shown in the notice. */
export const FAILURE_MESSAGES: Record<PolishFailureReason, string> = {
  'no-key': 'no API key is configured',
  offline: "couldn't reach Anthropic",
  auth: 'the API key was rejected',
  'rate-limit': 'too many requests, try again shortly',
  timeout: 'the request timed out',
  refusal: 'the model declined this request',
  'invalid-output': 'the reply could not be used',
  'api-error': 'Anthropic returned an error',
  aborted: 'the request was cancelled',
};

/** The subset of the SDK client that polish uses; an injection point for unit tests. */
export interface MessagesClientLike {
  messages: {
    create(
      body: Anthropic.MessageCreateParamsNonStreaming,
      options?: { timeout?: number; maxRetries?: number; signal?: AbortSignal },
    ): Promise<Pick<Anthropic.Message, 'stop_reason' | 'content'>>;
  };
}

type PolishEnv = Pick<ImportMetaEnv, 'VITE_ANTHROPIC_API_KEY' | 'VITE_ANTHROPIC_MODEL'>;

function apiKeyFrom(env: PolishEnv): string | null {
  const key = env.VITE_ANTHROPIC_API_KEY?.trim();
  return key ? key : null;
}

export function isPolishAvailable(env: PolishEnv = import.meta.env): boolean {
  return apiKeyFrom(env) !== null;
}

function fail(reason: PolishFailureReason): PolishResult {
  return { ok: false, reason, message: FAILURE_MESSAGES[reason] };
}

type Sdk = typeof import('@anthropic-ai/sdk');

function mapError(error: unknown, sdk: Sdk | null, signal?: AbortSignal): PolishFailureReason {
  if (signal?.aborted) return 'aborted';
  if (!sdk) return 'api-error';
  const A = sdk.default;
  if (error instanceof A.APIUserAbortError) return 'aborted';
  // Timeout subclasses the connection error, so check it first.
  if (error instanceof A.APIConnectionTimeoutError) return 'timeout';
  if (error instanceof A.APIConnectionError) return 'offline';
  if (error instanceof A.AuthenticationError) return 'auth';
  if (error instanceof A.RateLimitError) return 'rate-limit';
  return 'api-error';
}

export async function polishIdeas(
  original: IdeaSet,
  opts: {
    signal?: AbortSignal;
    createClient?: (apiKey: string) => MessagesClientLike;
    /** Defaults to import.meta.env; overridable for tests. */
    env?: PolishEnv;
  } = {},
): Promise<PolishResult> {
  const { signal } = opts;
  const env = opts.env ?? import.meta.env;
  const apiKey = apiKeyFrom(env);
  if (!apiKey) return fail('no-key');
  if (signal?.aborted) return fail('aborted');

  let sdk: Sdk | null = null;
  try {
    sdk = await import('@anthropic-ai/sdk');
    const client: MessagesClientLike =
      opts.createClient?.(apiKey) ?? new sdk.default({ apiKey, dangerouslyAllowBrowser: true });
    const model = env.VITE_ANTHROPIC_MODEL?.trim() || DEFAULT_MODEL;

    const body: Anthropic.MessageCreateParamsNonStreaming = {
      model,
      max_tokens: MAX_TOKENS,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: buildUserMessage(original) }],
      // Thinking off only on the default model; some other models reject { type: 'disabled' }.
      ...(model === DEFAULT_MODEL ? { thinking: { type: 'disabled' as const } } : {}),
      output_config: { effort: 'low', format: { type: 'json_schema', schema: REPLY_SCHEMA } },
    };

    const response = await client.messages.create(body, { timeout: TIMEOUT_MS, maxRetries: MAX_RETRIES, signal });
    if (signal?.aborted) return fail('aborted');
    if (response.stop_reason === 'refusal') return fail('refusal');
    if (response.stop_reason !== 'end_turn') return fail('invalid-output');

    const text = response.content
      .filter((b): b is Anthropic.TextBlock => b.type === 'text')
      .map((b) => b.text)
      .join('');
    const sent = original.ideas.map((i) => i.index);
    const validated = validateReply(text, sent);
    if (!validated.ok) return fail('invalid-output');

    const ideas: TitleIdea[] = original.ideas.map((idea) => {
      const newText = validated.titles.get(idea.index) as string;
      return { ...idea, text: newText, polished: true, score: scoreTitle(newText, original.request) };
    });
    return { ok: true, set: { request: original.request, ideas, source: 'ai-polish' } };
  } catch (error) {
    // Never log or surface raw error bodies: they can echo request details.
    return fail(mapError(error, sdk, signal));
  }
}
