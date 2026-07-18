import { describe, expect, it, vi, afterEach } from 'vitest';
import { createOpenRouterClient } from '../openRouterClient.ts';

const ORIGINAL_ENV = { ...process.env };

afterEach(() => {
  process.env = { ...ORIGINAL_ENV };
  vi.unstubAllGlobals();
});

describe('createOpenRouterClient', () => {
  it('throws a clear error when OPENROUTER_API_KEY is not set', () => {
    delete process.env.OPENROUTER_API_KEY;
    expect(() => createOpenRouterClient()).toThrow(/OPENROUTER_API_KEY is not set/);
  });

  it('sends the system prompt as the first message and reshapes the OpenAI-style response', async () => {
    process.env.OPENROUTER_API_KEY = 'test-key';
    const fetchMock = vi.fn(async (_url: string, _options?: RequestInit) => ({
      ok: true,
      json: async () => ({ choices: [{ message: { content: '{"hello":"world"}' } }] }),
    }));
    vi.stubGlobal('fetch', fetchMock);

    const client = createOpenRouterClient();
    const result = await client.messages.create({
      model: 'ignored-by-openrouter',
      max_tokens: 1000,
      system: 'you are a script writer',
      messages: [{ role: 'user', content: 'write something' }],
    });

    expect(result).toEqual({ content: [{ type: 'text', text: '{"hello":"world"}' }] });

    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe('https://openrouter.ai/api/v1/chat/completions');
    const body = JSON.parse(options!.body as string);
    expect(body.model).toBe('openai/gpt-oss-120b');
    expect(body.messages[0]).toEqual({ role: 'system', content: 'you are a script writer' });
    expect(body.messages[1]).toEqual({ role: 'user', content: 'write something' });
  });

  it('respects OPENROUTER_MODEL when set', async () => {
    process.env.OPENROUTER_API_KEY = 'test-key';
    process.env.OPENROUTER_MODEL = 'openai/gpt-oss-20b';
    const fetchMock = vi.fn(async (_url: string, _options?: RequestInit) => ({
      ok: true,
      json: async () => ({ choices: [{ message: { content: 'ok' } }] }),
    }));
    vi.stubGlobal('fetch', fetchMock);

    await createOpenRouterClient().messages.create({
      model: 'ignored',
      max_tokens: 10,
      system: 's',
      messages: [],
    });

    const body = JSON.parse(fetchMock.mock.calls[0][1]!.body as string);
    expect(body.model).toBe('openai/gpt-oss-20b');
  });

  it('throws with the response body when the request fails', async () => {
    process.env.OPENROUTER_API_KEY = 'test-key';
    vi.stubGlobal(
      'fetch',
      vi.fn(async (_url: string, _options?: RequestInit) => ({
        ok: false,
        status: 402,
        text: async () => 'insufficient credits',
      })),
    );

    await expect(
      createOpenRouterClient().messages.create({ model: 'x', max_tokens: 10, system: 's', messages: [] }),
    ).rejects.toThrow(/402.*insufficient credits/s);
  });
});
