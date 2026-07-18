import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { compileTimeline } from '../compiler.ts';
import { ContentDocumentSchema, type ContentDocument } from '../../schema/content.ts';
import type { Scene } from '../../schema/scene.ts';

const SAMPLE_PATH = new URL('../../content/samples/superset-sample.json', import.meta.url);

function readSampleDoc(): ContentDocument {
  const raw = JSON.parse(readFileSync(SAMPLE_PATH, 'utf-8'));
  return ContentDocumentSchema.parse(raw);
}

describe('compileTimeline', () => {
  it('chains scene startFrame to the previous scene end, and sums total duration', () => {
    const doc: ContentDocument = {
      id: 'chain-test',
      scenes: [
        { id: 'a', sceneType: 'kineticWord', background: 'chalk', words: [{ en: 'A' }, { en: 'B' }] },
        { id: 'b', sceneType: 'kineticWord', background: 'chalk', words: [{ en: 'C' }] },
      ],
    };
    const timeline = compileTimeline(doc);
    expect(timeline.scenes[1].startFrame).toBe(timeline.scenes[0].durationInFrames);
    expect(timeline.totalDurationInFrames).toBe(
      timeline.scenes[0].durationInFrames + timeline.scenes[1].durationInFrames,
    );
  });

  it('uses the default coldOpen duration when durationSeconds is omitted', () => {
    const doc: ContentDocument = {
      id: 'cold-open-default',
      scenes: [{ id: 'a', sceneType: 'coldOpen', background: 'chalk', characterAssetId: 'squat-good-top' }],
    };
    const timeline = compileTimeline(doc);
    expect(timeline.scenes[0].durationInFrames).toBe(90); // 3s default * 30fps
  });

  it('respects an explicit coldOpen durationSeconds override', () => {
    const doc: ContentDocument = {
      id: 'cold-open-override',
      scenes: [
        {
          id: 'a',
          sceneType: 'coldOpen',
          background: 'chalk',
          characterAssetId: 'squat-good-top',
          durationSeconds: 2,
        },
      ],
    };
    const timeline = compileTimeline(doc);
    expect(timeline.scenes[0].durationInFrames).toBe(60);
  });

  it('uses voiceover duration instead of the default/override when a manifest entry exists', () => {
    const doc: ContentDocument = {
      id: 'vo-duration-test',
      scenes: [
        {
          id: 'a',
          sceneType: 'coldOpen',
          background: 'chalk',
          characterAssetId: 'squat-good-top',
          durationSeconds: 3, // should be ignored — voiceover wins
        },
      ],
    };
    const timeline = compileTimeline(doc, undefined, { a: { audioAssetId: 'vo-a-en', durationMs: 4200 } });
    const scene = timeline.scenes[0];
    expect(scene.durationInFrames).toBe(126); // 4.2s * 30fps, not the 3s durationSeconds
    expect(scene.sceneType === 'coldOpen' && scene.voiceoverAudioAssetId).toBe('vo-a-en');
  });

  it('falls back to durationSeconds/default when no voiceover manifest entry exists for the scene', () => {
    const doc: ContentDocument = {
      id: 'no-vo-duration-test',
      scenes: [{ id: 'a', sceneType: 'coldOpen', background: 'chalk', characterAssetId: 'squat-good-top' }],
    };
    const timeline = compileTimeline(doc, undefined, { 'a-different-scene': { audioAssetId: 'x', durationMs: 1000 } });
    expect(timeline.scenes[0].durationInFrames).toBe(90); // untouched default
  });

  it('passes a coldOpen muscleHighlight region through untouched, and omits it when absent', () => {
    const withHighlight: ContentDocument = {
      id: 'highlight-test',
      scenes: [
        {
          id: 'a',
          sceneType: 'coldOpen',
          background: 'chalk',
          characterAssetId: 'squat-good-top',
          muscleHighlight: { x: 0.4, y: 0.25, width: 0.2, height: 0.28 },
        },
      ],
    };
    const timeline = compileTimeline(withHighlight);
    const scene = timeline.scenes[0];
    expect(scene.sceneType === 'coldOpen' && scene.muscleHighlight).toEqual({
      x: 0.4,
      y: 0.25,
      width: 0.2,
      height: 0.28,
    });

    const withoutHighlight: ContentDocument = {
      id: 'no-highlight-test',
      scenes: [{ id: 'a', sceneType: 'coldOpen', background: 'chalk', characterAssetId: 'squat-good-top' }],
    };
    const scene2 = compileTimeline(withoutHighlight).scenes[0];
    expect(scene2.sceneType === 'coldOpen' && scene2.muscleHighlight).toBeUndefined();
  });

  it('lands a kineticWord restFrame after the pop-in window, inside the first word', () => {
    const doc: ContentDocument = {
      id: 'rest-frame-test',
      scenes: [{ id: 'a', sceneType: 'kineticWord', background: 'chalk', words: [{ en: 'HELLO' }] }],
    };
    const timeline = compileTimeline(doc);
    const scene = timeline.scenes[0];
    expect(scene.restFrame).toBeGreaterThan(scene.startFrame); // never the still-transparent first frame
    expect(scene.restFrame).toBeLessThan(scene.startFrame + scene.durationInFrames); // stays inside the word's window
  });

  it('derives staticSlide duration from headline+subhead+body word count, with a floor', () => {
    const doc: ContentDocument = {
      id: 'static-slide-test',
      scenes: [
        {
          id: 'a',
          sceneType: 'staticSlide',
          background: 'chalk',
          characterAssetId: 'squat-good-bottom',
          headline: { en: 'MISTAKE ONE' }, // 2 words
          subhead: { en: 'KNEES CAVING IN' }, // 3 words
          body: { en: 'Your knees should track over your toes every single rep' }, // 10 words
        },
      ],
    };
    const timeline = compileTimeline(doc);
    // 15 words * 280ms = 4200ms = 126 frames @ 30fps, well above the 2s floor
    expect(timeline.scenes[0].durationInFrames).toBe(126);
    expect(timeline.scenes[0].restFrame).toBe(0);
  });

  it('enforces the staticSlide minimum duration for a short headline-only slide', () => {
    const doc: ContentDocument = {
      id: 'static-slide-floor-test',
      scenes: [
        {
          id: 'a',
          sceneType: 'staticSlide',
          background: 'chalk',
          characterAssetId: 'squat-good-top',
          headline: { en: 'DO THIS' },
        },
      ],
    };
    const timeline = compileTimeline(doc);
    expect(timeline.scenes[0].durationInFrames).toBe(60); // 2s floor @ 30fps
  });

  it('throws for an unhandled sceneType via the exhaustiveness check', () => {
    const doc = {
      id: 'bogus',
      scenes: [{ id: 'a', sceneType: 'notARealSceneType', background: 'chalk' } as unknown as Scene],
    } as ContentDocument;
    expect(() => compileTimeline(doc)).toThrow();
  });

  it('compiles the superset sample to the exact expected golden timeline', () => {
    const timeline = compileTimeline(readSampleDoc());

    expect(timeline.fps).toBe(30);
    expect(timeline.width).toBe(1080);
    expect(timeline.height).toBe(1920);
    expect(timeline.watermark).toEqual({ text: '@scrollgains' });
    expect(timeline.scenes).toHaveLength(5);

    const [coldOpen, hook, squat, pushup, closer] = timeline.scenes;

    expect(coldOpen).toMatchObject({ id: 'cold-open', sceneType: 'coldOpen', startFrame: 0, durationInFrames: 90, restFrame: 0 });
    // restFrame lands after the 4-frame pop-in completes, not at the word's
    // first (still-transparent) frame — see WORD_POP_IN_FRAMES.
    expect(hook).toMatchObject({ id: 'hook', sceneType: 'kineticWord', startFrame: 90, durationInFrames: 72, restFrame: 94 });
    expect(squat).toMatchObject({ id: 'squat-demo', sceneType: 'exerciseDemo', startFrame: 162, durationInFrames: 188, restFrame: 181 });
    expect(pushup).toMatchObject({ id: 'pushup-demo', sceneType: 'exerciseDemo', startFrame: 350, durationInFrames: 188, restFrame: 369 });
    expect(closer).toMatchObject({ id: 'closer', sceneType: 'kineticWord', startFrame: 538, durationInFrames: 36, restFrame: 542 });

    expect(timeline.totalDurationInFrames).toBe(574);

    if (squat.sceneType === 'exerciseDemo') {
      expect(squat.cycle).toEqual({ holdFrames: 39, transitionFrames: 8, cycleFrames: 94, repCount: 2 });
    }
  });
});
