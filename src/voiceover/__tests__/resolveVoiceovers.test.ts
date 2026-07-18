import { describe, expect, it, vi, afterEach } from 'vitest';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { ContentDocument } from '../../schema/content.ts';
import type { TtsProvider } from '../ttsProvider.ts';

vi.mock('music-metadata', () => ({
  parseBuffer: vi.fn(async () => ({ format: { duration: 2.5 } })),
}));

const { resolveVoiceovers } = await import('../resolveVoiceovers.ts');

function tempDir(): string {
  return mkdtempSync(join(tmpdir(), 'content-engine-vo-test-'));
}

describe('resolveVoiceovers', () => {
  const dirsToClean: string[] = [];
  afterEach(() => {
    for (const dir of dirsToClean.splice(0)) {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('is a no-op — no provider calls, no directory created — when nothing needs a voiceover', async () => {
    const doc: ContentDocument = {
      id: 'no-vo',
      scenes: [{ id: 'a', sceneType: 'kineticWord', background: 'chalk', words: [{ en: 'HI' }] }],
    };
    const synthesize = vi.fn();
    const outDir = join(tempDir(), 'audio');
    dirsToClean.push(outDir);

    const manifest = await resolveVoiceovers(doc, 'en', { synthesize } as TtsProvider, outDir);

    expect(manifest).toEqual({});
    expect(synthesize).not.toHaveBeenCalled();
    expect(existsSync(outDir)).toBe(false);
  });

  it('synthesizes voiceover for coldOpen scenes with a voiceover field, resolving locale text', async () => {
    const doc: ContentDocument = {
      id: 'with-vo',
      scenes: [
        {
          id: 'cold-open',
          sceneType: 'coldOpen',
          background: 'chalk',
          characterAssetId: 'squat-good-top',
          voiceover: { en: 'This is your superset', es: 'Este es tu superset' },
        },
      ],
    };
    const synthesize = vi.fn(async () => ({ audioBuffer: Buffer.from('fake-mp3-bytes') }));
    const outDir = tempDir();
    dirsToClean.push(outDir);

    const manifest = await resolveVoiceovers(doc, 'es', { synthesize } as TtsProvider, outDir);

    expect(synthesize).toHaveBeenCalledWith('Este es tu superset', 'es');
    expect(manifest['cold-open']).toEqual({ audioAssetId: 'vo-cold-open-es', durationMs: 2500 });
    expect(readFileSync(join(outDir, 'vo-cold-open-es.mp3'))).toEqual(Buffer.from('fake-mp3-bytes'));
  });

  it('falls back to en when the requested locale has no translated voiceover text', async () => {
    const doc: ContentDocument = {
      id: 'fallback-vo',
      scenes: [
        {
          id: 'cold-open',
          sceneType: 'coldOpen',
          background: 'chalk',
          characterAssetId: 'squat-good-top',
          voiceover: { en: 'English only' },
        },
      ],
    };
    const synthesize = vi.fn(async () => ({ audioBuffer: Buffer.from('bytes') }));
    const outDir = tempDir();
    dirsToClean.push(outDir);

    await resolveVoiceovers(doc, 'fr', { synthesize } as TtsProvider, outDir);

    expect(synthesize).toHaveBeenCalledWith('English only', 'fr');
  });

  it('ignores kineticWord/exerciseDemo/staticSlide scenes entirely, even alongside a coldOpen with voiceover', async () => {
    const doc: ContentDocument = {
      id: 'mixed',
      scenes: [
        {
          id: 'cold-open',
          sceneType: 'coldOpen',
          background: 'chalk',
          characterAssetId: 'squat-good-top',
          voiceover: { en: 'Hook line' },
        },
        { id: 'hook', sceneType: 'kineticWord', background: 'chalk', words: [{ en: 'THIS' }] },
      ],
    };
    const synthesize = vi.fn(async () => ({ audioBuffer: Buffer.from('bytes') }));
    const outDir = tempDir();
    dirsToClean.push(outDir);

    const manifest = await resolveVoiceovers(doc, 'en', { synthesize } as TtsProvider, outDir);

    expect(synthesize).toHaveBeenCalledTimes(1);
    expect(Object.keys(manifest)).toEqual(['cold-open']);
  });
});
