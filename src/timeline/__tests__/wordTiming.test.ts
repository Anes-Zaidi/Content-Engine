import { describe, expect, it } from 'vitest';
import { computeWordTiming, msToFrames } from '../wordTiming.ts';

describe('msToFrames', () => {
  it('converts exact ms to frames at 30fps', () => {
    expect(msToFrames(1000, 30)).toBe(30);
    expect(msToFrames(500, 30)).toBe(15);
  });

  it('rounds non-integer ratios to the nearest frame (round-half-up)', () => {
    expect(msToFrames(600, 30)).toBe(18); // exact
    expect(msToFrames(333, 30)).toBe(10); // 9.99 -> 10
    expect(msToFrames(316, 30)).toBe(9); // 9.48 -> 9
    expect(msToFrames(250, 30)).toBe(8); // 7.5 -> 8 (round-half-up)
  });
});

describe('computeWordTiming', () => {
  it('throws on an empty word list', () => {
    expect(() => computeWordTiming([], 600, 30)).toThrow();
  });

  it('produces sequential, equal-length, non-overlapping frame windows', () => {
    const words = [{ en: 'THIS' }, { en: 'IS' }, { en: 'A' }, { en: 'TEST' }];
    const beats = computeWordTiming(words, 600, 30);
    expect(beats).toHaveLength(4);
    expect(beats[0].startFrame).toBe(0);
    expect(beats[1].startFrame).toBe(18);
    expect(beats[2].startFrame).toBe(36);
    expect(beats[3].startFrame).toBe(54);
    for (const beat of beats) {
      expect(beat.durationInFrames).toBe(18);
    }
  });

  it('preserves the original LocalizedText per word', () => {
    const words = [{ en: 'HELLO', es: 'HOLA' }];
    const beats = computeWordTiming(words, 600, 30);
    expect(beats[0].text).toEqual({ en: 'HELLO', es: 'HOLA' });
  });
});
