import { describe, expect, it } from 'vitest';
import { buildScriptWriterPrompt } from '../prompt.ts';

describe('buildScriptWriterPrompt', () => {
  it('embeds the topic in the user message', () => {
    const { user } = buildScriptWriterPrompt('threeMistakes', 'deadlift mistakes');
    expect(user).toContain('deadlift mistakes');
  });

  it('includes the threeMistakes-specific scene ordering and its reference example', () => {
    const { system } = buildScriptWriterPrompt('threeMistakes', 'topic');
    expect(system).toContain('Template: threeMistakes');
    expect(system).toContain('MISTAKE #1');
    expect(system).toContain('"id": "three-mistakes-sample"'); // the embedded few-shot example
  });

  it('includes the superset-specific scene ordering and its reference example', () => {
    const { system } = buildScriptWriterPrompt('superset', 'topic');
    expect(system).toContain('Template: superset');
    expect(system).toContain('muscleHighlight');
    expect(system).toContain('"id": "superset-sample"'); // the embedded few-shot example
  });

  it('lists every real character asset id so the model cannot invent one', () => {
    const { system } = buildScriptWriterPrompt('threeMistakes', 'topic');
    for (const id of ['squat-good-top', 'squat-bad-knees', 'pushup-bad-elbows']) {
      if (id === 'pushup-bad-elbows') {
        expect(system).not.toContain(id); // sanity check: a NON-existent id must not appear
      } else {
        expect(system).toContain(id);
      }
    }
  });
});
