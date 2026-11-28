import Anthropic from '@anthropic-ai/sdk';
import { describe, expect, it, vi } from 'vitest';
import { generateIdeas } from '../../src/lib/generator';
import { DEFAULT_MODEL, isPolishAvailable, polishIdeas, type MessagesClientLike } from '../../src/lib/polish';
import { validateRequest } from '../../src/lib/request';
import { scoreTitle } from '../../src/lib/scorer';
import type { IdeaSet } from '../../src/lib/types';

// Obviously fake placeholder used only to check it never leaks into messages.
const FAKE_KEY = 'test-key-not-real-0000';

function set(): IdeaSet {
  const r = validateRequest({ topic: 'home espresso for beginners', keyword: 'espresso machine' });
  if (!r.ok) throw new Error(r.error);
  return generateIdeas(r.request);
}

function reply(titles: Array<{ id: unknown; title: unknown }>, stop_reason = 'end_turn') {
  return { stop_reason, content: [{ type: 'text', text: JSON.stringify({ titles }) }] };
}

function okReply(s: IdeaSet) {
  return reply(s.ideas.map((i) => ({ id: i.index, title: `Polished ${i.text}` })));
}

function mockClient(impl: (body: unknown, options: unknown) => Promise<unknown>) {
  const create = vi.fn(impl);
  const client = { messages: { create } } as unknown as MessagesClientLike;
  return { client, create, createClient: vi.fn(() => client) };
}

const env = { VITE_ANTHROPIC_API_KEY: FAKE_KEY } as ImportMetaEnv;

describe('isPolishAvailable', () => {
  it('is false for a missing, blank or whitespace key', () => {
    expect(isPolishAvailable({} as ImportMetaEnv)).toBe(false);
    expect(isPolishAvailable({ VITE_ANTHROPIC_API_KEY: '' } as ImportMetaEnv)).toBe(false);
    expect(isPolishAvailable({ VITE_ANTHROPIC_API_KEY: '   ' } as ImportMetaEnv)).toBe(false);
  });
  it('is true for a non-blank key', () => {
    expect(isPolishAvailable(env)).toBe(true);
  });
});

describe('polishIdeas: success', () => {
  it('returns a polished, re-scored set that keeps id, index and pattern', async () => {
    const s = set();
    const m = mockClient(async () => okReply(s));
    const r = await polishIdeas(s, { createClient: m.createClient, env });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(m.createClient).toHaveBeenCalledWith(FAKE_KEY);
    expect(r.set.source).toBe('ai-polish');
    expect(r.set.request).toBe(s.request);
    r.set.ideas.forEach((idea, i) => {
      const orig = s.ideas[i]!;
      expect(idea.polished).toBe(true);
      expect(idea.id).toBe(orig.id);
      expect(idea.index).toBe(orig.index);
      expect(idea.pattern).toBe(orig.pattern);
      expect(idea.text).toBe(`Polished ${orig.text}`);
      expect(idea.score).toEqual(scoreTitle(idea.text, s.request));
    });
    // the original set is untouched
    expect(s.ideas.every((i) => !i.polished)).toBe(true);
  });

  it('sends the documented request shape', async () => {
    const s = set();
    const m = mockClient(async () => okReply(s));
    const controller = new AbortController();
    await polishIdeas(s, { createClient: m.createClient, env, signal: controller.signal });
    const [body, options] = m.create.mock.calls[0] as [Record<string, unknown>, Record<string, unknown>];
    expect(body.model).toBe(DEFAULT_MODEL);
    expect(DEFAULT_MODEL).toBe('claude-haiku-5-5');
    expect(body.thinking).toEqual({ type: 'disabled' });
    const oc = body.output_config as { effort: string; format: { type: string; schema: unknown } };
    expect(oc.effort).toBe('low');
    expect(oc.format.type).toBe('json_schema');
    expect(oc.format.schema).toBeTypeOf('object');
    expect(body).not.toHaveProperty('temperature');
    const messages = body.messages as Array<{ role: string; content: string }>;
    expect(messages).toHaveLength(1);
    expect(messages[0]!.role).toBe('user'); // no assistant prefill
    expect(options).toMatchObject({ timeout: 15000, maxRetries: 1, signal: controller.signal });
  });

  it('sends only topic, keyword and {id, pattern, title} items with integer ids', async () => {
    const s = set();
    const m = mockClient(async () => okReply(s));
    await polishIdeas(s, { createClient: m.createClient, env });
    const [body] = m.create.mock.calls[0] as unknown as [Record<string, unknown>];
    const payload = JSON.parse((body.messages as Array<{ content: string }>)[0]!.content);
    expect(Object.keys(payload).sort()).toEqual(['items', 'keyword', 'topic']);
    expect(payload.topic).toBe('home espresso for beginners');
    expect(payload.keyword).toBe('espresso machine');
    expect(payload.items).toHaveLength(20);
    payload.items.forEach((item: Record<string, unknown>, i: number) => {
      expect(Object.keys(item).sort()).toEqual(['id', 'pattern', 'title']);
      expect(item.id).toBe(i);
      expect(item.title).toBe(s.ideas[i]!.text);
    });
    const wire = JSON.stringify(body);
    for (const idea of s.ideas) expect(wire).not.toContain(idea.id);
    expect(wire).not.toContain(FAKE_KEY);
  });

  it('omits thinking when another model is configured', async () => {
    const s = set();
    const m = mockClient(async () => okReply(s));
    await polishIdeas(s, { createClient: m.createClient, env: { ...env, VITE_ANTHROPIC_MODEL: 'claude-opus-5-5' } });
    const [body] = m.create.mock.calls[0] as unknown as [Record<string, unknown>];
    expect(body.model).toBe('claude-opus-5-5');
    expect(body).not.toHaveProperty('thinking');
  });

  it('maps shuffled reply ids back to the right ideas by index', async () => {
    const s = set();
    const items = s.ideas.map((i) => ({ id: i.index, title: `New ${i.index}` })).reverse();
    const m = mockClient(async () => reply(items));
    const r = await polishIdeas(s, { createClient: m.createClient, env });
    expect(r.ok).toBe(true);
    if (r.ok) r.set.ideas.forEach((idea, i) => expect(idea.text).toBe(`New ${i}`));
  });
});

describe('polishIdeas: failures never throw and map to a reason', () => {
  const s = set();
  const headers = new Headers();
  const cases: Array<[string, () => Promise<unknown>, string]> = [
    ['connection error', async () => { throw new Anthropic.APIConnectionError({ message: 'down' }); }, 'offline'],
    ['timeout', async () => { throw new Anthropic.APIConnectionTimeoutError({ message: 'slow' }); }, 'timeout'],
    ['401', async () => { throw new Anthropic.AuthenticationError(401, {}, `bad key ${FAKE_KEY}`, headers); }, 'auth'],
    ['429', async () => { throw new Anthropic.RateLimitError(429, {}, 'slow down', headers); }, 'rate-limit'],
    ['500', async () => { throw new Anthropic.InternalServerError(500, {}, 'oops', headers); }, 'api-error'],
    ['400', async () => { throw new Anthropic.BadRequestError(400, {}, 'bad', headers); }, 'api-error'],
    ['abort', async () => { throw new Anthropic.APIUserAbortError(); }, 'aborted'],
    ['unknown throw', async () => { throw new Error(`boom ${FAKE_KEY}`); }, 'api-error'],
    ['refusal', async () => reply([], 'refusal'), 'refusal'],
    ['max_tokens', async () => reply(s.ideas.map((i) => ({ id: i.index, title: 'x' })), 'max_tokens'), 'invalid-output'],
    ['bad JSON', async () => ({ stop_reason: 'end_turn', content: [{ type: 'text', text: '{"titles": [' }] }), 'invalid-output'],
    ['no text block', async () => ({ stop_reason: 'end_turn', content: [] }), 'invalid-output'],
    ['missing id', async () => reply(s.ideas.slice(1).map((i) => ({ id: i.index, title: 't' }))), 'invalid-output'],
    ['extra id', async () => reply([...s.ideas.map((i) => ({ id: i.index, title: 't' })), { id: 20, title: 't' }]), 'invalid-output'],
    ['duplicate id', async () => reply(s.ideas.map((i) => ({ id: i.index === 1 ? 0 : i.index, title: 't' }))), 'invalid-output'],
    ['non-integer id', async () => reply(s.ideas.map((i) => ({ id: i.index === 3 ? 3.5 : i.index, title: 't' }))), 'invalid-output'],
    ['string id', async () => reply(s.ideas.map((i) => ({ id: String(i.index), title: 't' }))), 'invalid-output'],
    ['empty title', async () => reply(s.ideas.map((i) => ({ id: i.index, title: i.index === 2 ? '   ' : 't' }))), 'invalid-output'],
    ['too-long title', async () => reply(s.ideas.map((i) => ({ id: i.index, title: i.index === 2 ? 'x'.repeat(121) : 't' }))), 'invalid-output'],
  ];

  it.each(cases)('%s → reason', async (_name, impl, reason) => {
    const m = mockClient(impl);
    const r = await polishIdeas(s, { createClient: m.createClient, env });
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.reason).toBe(reason);
    expect(r.message.length).toBeGreaterThan(0);
    expect(r.message).not.toContain(FAKE_KEY);
  });

  it('accepts a 120-grapheme title', async () => {
    const m = mockClient(async () => reply(s.ideas.map((i) => ({ id: i.index, title: i.index === 2 ? 'x'.repeat(120) : 't' }))));
    expect((await polishIdeas(s, { createClient: m.createClient, env })).ok).toBe(true);
  });

  it('returns no-key without calling the client', async () => {
    const m = mockClient(async () => okReply(s));
    const r = await polishIdeas(s, { createClient: m.createClient, env: {} as ImportMetaEnv });
    expect(r).toMatchObject({ ok: false, reason: 'no-key' });
    expect(m.createClient).not.toHaveBeenCalled();
  });

  it('returns aborted for an already-aborted signal', async () => {
    const m = mockClient(async () => okReply(s));
    const c = new AbortController();
    c.abort();
    const r = await polishIdeas(s, { createClient: m.createClient, env, signal: c.signal });
    expect(r).toMatchObject({ ok: false, reason: 'aborted' });
  });

  it('returns aborted when the signal fires during the request', async () => {
    const c = new AbortController();
    const m = mockClient(async () => {
      c.abort();
      return okReply(s);
    });
    const r = await polishIdeas(s, { createClient: m.createClient, env, signal: c.signal });
    expect(r).toMatchObject({ ok: false, reason: 'aborted' });
  });
});
