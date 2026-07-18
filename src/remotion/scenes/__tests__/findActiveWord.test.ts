import { describe, expect, it } from 'vitest';
import { findActiveWord } from '../findActiveWord.ts';
import { computeWordTiming } from '../../../timeline/wordTiming.ts';

describe('findActiveWord', () => {
  const words = computeWordTiming([{ en: 'THIS' }, { en: 'IS' }, { en: 'A' }, { en: 'TEST' }], 600, 30);
  // durations: 18 frames each -> windows [0,18) [18,36) [36,54) [54,72)

  it('returns the first word at frame 0', () => {
    expect(findActiveWord(0, words)?.text.en).toBe('THIS');
  });

  it('returns the correct word at an interior boundary frame', () => {
    expect(findActiveWord(18, words)?.text.en).toBe('IS');
    expect(findActiveWord(17, words)?.text.en).toBe('THIS');
  });

  it('returns the last word at the last valid frame, and undefined past the end', () => {
    expect(findActiveWord(71, words)?.text.en).toBe('TEST');
    expect(findActiveWord(72, words)).toBeUndefined();
  });

  it('never returns two overlapping matches (each frame maps to exactly one word)', () => {
    for (let frame = 0; frame < 72; frame++) {
      const matches = words.filter((w) => frame >= w.startFrame && frame < w.startFrame + w.durationInFrames);
      expect(matches).toHaveLength(1);
    }
  });
});
