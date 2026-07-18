import { describe, expect, it } from 'vitest';
import { computeReadingDurationFrames } from '../readingDuration.ts';

describe('computeReadingDurationFrames', () => {
  it('computes frames from total word count across all provided texts', () => {
    // 10 words total, 280ms/word = 2800ms = 84 frames @ 30fps
    const frames = computeReadingDurationFrames(
      [{ en: 'one two three four five' }, { en: 'six seven eight nine ten' }],
      280,
      0,
      30,
    );
    expect(frames).toBe(84);
  });

  it('ignores undefined entries (e.g. an absent subhead/body)', () => {
    const frames = computeReadingDurationFrames([{ en: 'one two' }, undefined, undefined], 280, 0, 30);
    expect(frames).toBe(msToFramesHelper(2 * 280));
  });

  it('enforces the minimum duration when word count would compute shorter', () => {
    const frames = computeReadingDurationFrames([{ en: 'hi' }], 280, 3, 30);
    expect(frames).toBe(90); // 3s floor @ 30fps, since 2 words * 280ms is well under 3s
  });

  it('treats empty/whitespace-only text as zero words', () => {
    const frames = computeReadingDurationFrames([{ en: '   ' }], 280, 1, 30);
    expect(frames).toBe(30); // falls back to the 1s minimum
  });
});

function msToFramesHelper(ms: number): number {
  return Math.round((ms / 1000) * 30);
}
