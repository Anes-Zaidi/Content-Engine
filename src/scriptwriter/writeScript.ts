import Anthropic from '@anthropic-ai/sdk';
import { ContentDocumentSchema, type ContentDocument } from '../schema/content.ts';
import { buildScriptWriterPrompt, type ScriptTemplate } from './prompt.ts';

const DEFAULT_MODEL = process.env.ANTHROPIC_MODEL ?? 'claude-sonnet-5';
const MAX_ATTEMPTS = 3;

/** Narrow structural type instead of importing Anthropic's full SDK types,
 * so a fake client can be injected in tests without constructing a real
 * Anthropic instance (which requires an API key at construction time). */
export interface AnthropicClientLike {
  messages: {
    create(params: {
      model: string;
      max_tokens: number;
      system: string;
      messages: Array<{ role: 'user' | 'assistant'; content: string }>;
    }): Promise<{ content: Array<{ type: string; text?: string }> }>;
  };
}

function extractJsonText(rawText: string): string {
  // The prompt asks for raw JSON only, but strip markdown fences
  // defensively in case the model adds them anyway.
  const fenced = rawText.match(/```(?:json)?\s*([\s\S]*?)```/);
  return (fenced ? fenced[1] : rawText).trim();
}

/**
 * Calls Claude to produce a ContentDocument for a topic, self-correcting
 * up to MAX_ATTEMPTS times by feeding validation errors back into the
 * conversation when the response fails schema validation or isn't valid
 * JSON at all. This is the ONLY place an LLM touches this pipeline — the
 * Timeline Compiler downstream never calls out to a model (see compiler.ts).
 */
export async function writeScript(
  topic: string,
  template: ScriptTemplate,
  client: AnthropicClientLike = new Anthropic(),
): Promise<ContentDocument> {
  const { system, user } = buildScriptWriterPrompt(template, topic);
  const messages: Array<{ role: 'user' | 'assistant'; content: string }> = [{ role: 'user', content: user }];

  let lastErrorSummary = '(no attempts made)';

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const response = await client.messages.create({
      model: DEFAULT_MODEL,
      max_tokens: 4096,
      system,
      messages,
    });

    const textBlock = response.content.find((block) => block.type === 'text');
    const rawText = textBlock?.text ?? '';
    const jsonText = extractJsonText(rawText);

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(jsonText);
    } catch (err) {
      lastErrorSummary = `response was not valid JSON: ${err instanceof Error ? err.message : String(err)}`;
      messages.push({ role: 'assistant', content: rawText });
      messages.push({
        role: 'user',
        content: `That was not valid JSON (${lastErrorSummary}). Reply with ONLY the corrected JSON, no commentary, no code fences.`,
      });
      continue;
    }

    const result = ContentDocumentSchema.safeParse(parsedJson);
    if (result.success) {
      return result.data;
    }

    lastErrorSummary = result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`).join('; ');
    messages.push({ role: 'assistant', content: rawText });
    messages.push({
      role: 'user',
      content: `That JSON failed schema validation:\n${lastErrorSummary}\n\nReply with ONLY the corrected JSON, no commentary, no code fences.`,
    });
  }

  throw new Error(
    `writeScript: failed to produce a valid ContentDocument for "${topic}" after ${MAX_ATTEMPTS} attempts. ` +
      `Last error: ${lastErrorSummary}`,
  );
}
