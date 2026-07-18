import type { AnthropicClientLike } from './writeScript.ts';

const OPENROUTER_API_BASE = 'https://openrouter.ai/api/v1';
const DEFAULT_OPENROUTER_MODEL = 'openai/gpt-oss-120b';

/**
 * Implements the SAME structural interface writeScript() already depends
 * on (AnthropicClientLike), so writeScript's retry/validation logic needs
 * zero changes to run against a completely different provider — only the
 * request/response shape gets adapted here, at the edge.
 *
 * OpenRouter speaks the OpenAI chat-completions format: no separate
 * top-level `system` field (it's just the first message with role
 * "system"), and the reply lives at choices[0].message.content instead of
 * Anthropic's content-blocks array.
 */
export function createOpenRouterClient(): AnthropicClientLike {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    throw new Error(
      'OPENROUTER_API_KEY is not set. Get a key from openrouter.ai/keys and set it in your environment.',
    );
  }
  const model = process.env.OPENROUTER_MODEL ?? DEFAULT_OPENROUTER_MODEL;

  return {
    messages: {
      async create(params) {
        const response = await fetch(`${OPENROUTER_API_BASE}/chat/completions`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model,
            max_tokens: params.max_tokens,
            messages: [{ role: 'system', content: params.system }, ...params.messages],
          }),
        });

        if (!response.ok) {
          const errorBody = await response.text();
          throw new Error(`OpenRouter request failed (${response.status}): ${errorBody}`);
        }

        const data = (await response.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const text = data.choices?.[0]?.message?.content ?? '';
        return { content: [{ type: 'text', text }] };
      },
    },
  };
}
