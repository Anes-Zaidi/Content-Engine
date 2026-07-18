import { describe, expect, it, vi } from 'vitest';
import { writeScript, type AnthropicClientLike } from '../writeScript.ts';
import validSample from '../../content/samples/three-mistakes-sample.json';

function textResponse(text: string) {
  return { content: [{ type: 'text', text }] };
}

function fakeClient(...responses: Array<ReturnType<typeof textResponse>>): AnthropicClientLike {
  const create = vi.fn();
  for (const response of responses) {
    create.mockResolvedValueOnce(response);
  }
  return { messages: { create } };
}

describe('writeScript', () => {
  it('returns the parsed document immediately when the first response is already valid', async () => {
    const client = fakeClient(textResponse(JSON.stringify(validSample)));
    const doc = await writeScript('squat mistakes', 'threeMistakes', client);
    expect(doc.id).toBe('three-mistakes-sample');
    expect(client.messages.create).toHaveBeenCalledTimes(1);
  });

  it('strips markdown code fences before parsing', async () => {
    const client = fakeClient(textResponse('```json\n' + JSON.stringify(validSample) + '\n```'));
    const doc = await writeScript('squat mistakes', 'threeMistakes', client);
    expect(doc.id).toBe('three-mistakes-sample');
  });

  it('self-corrects: feeds validation errors back and succeeds on a later attempt', async () => {
    const invalid = { id: 'bad', scenes: [{ id: 'a', sceneType: 'notARealType' }] };
    const client = fakeClient(textResponse(JSON.stringify(invalid)), textResponse(JSON.stringify(validSample)));

    const doc = await writeScript('squat mistakes', 'threeMistakes', client);

    expect(doc.id).toBe('three-mistakes-sample');
    expect(client.messages.create).toHaveBeenCalledTimes(2);
    // second call's message history should include the validation error fed back
    const secondCallArgs = (client.messages.create as ReturnType<typeof vi.fn>).mock.calls[1][0];
    const lastUserMessage = secondCallArgs.messages[secondCallArgs.messages.length - 1];
    expect(lastUserMessage.content).toContain('failed schema validation');
  });

  it('recovers from a response that is not valid JSON at all', async () => {
    const client = fakeClient(textResponse('not json at all'), textResponse(JSON.stringify(validSample)));
    const doc = await writeScript('squat mistakes', 'threeMistakes', client);
    expect(doc.id).toBe('three-mistakes-sample');
  });

  it('throws a clear error after exhausting all attempts on persistently invalid output', async () => {
    const invalid = { id: 'bad', scenes: [] }; // empty scenes array fails schema (min 1)
    const client = fakeClient(
      textResponse(JSON.stringify(invalid)),
      textResponse(JSON.stringify(invalid)),
      textResponse(JSON.stringify(invalid)),
    );

    await expect(writeScript('squat mistakes', 'threeMistakes', client)).rejects.toThrow(
      /failed to produce a valid ContentDocument/,
    );
    expect(client.messages.create).toHaveBeenCalledTimes(3);
  });
});
