import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ContentDocumentSchema } from '../content.ts';

const SAMPLE_PATH = fileURLToPath(
  new URL('../../content/samples/superset-sample.json', import.meta.url),
);

function readSample(): unknown {
  return JSON.parse(readFileSync(SAMPLE_PATH, 'utf-8'));
}

describe('ContentDocumentSchema', () => {
  it('parses the superset sample without throwing', () => {
    const result = ContentDocumentSchema.safeParse(readSample());
    expect(result.success).toBe(true);
  });

  it('rejects a document with an empty scenes array', () => {
    const doc = readSample() as { scenes: unknown[] };
    doc.scenes = [];
    const result = ContentDocumentSchema.safeParse(doc);
    expect(result.success).toBe(false);
  });

  it('rejects a scene with an unknown sceneType with a clear message', () => {
    const doc = readSample() as { scenes: Array<{ sceneType: string }> };
    doc.scenes[0].sceneType = 'notARealSceneType';
    const result = ContentDocumentSchema.safeParse(doc);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.length).toBeGreaterThan(0);
    }
  });

  it('rejects an exerciseDemo scene missing posePair', () => {
    const doc = readSample() as { scenes: Array<Record<string, unknown>> };
    const demoScene = doc.scenes.find((s) => s.sceneType === 'exerciseDemo')!;
    delete demoScene.posePair;
    const result = ContentDocumentSchema.safeParse(doc);
    expect(result.success).toBe(false);
  });
});
