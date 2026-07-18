import { describe, expect, it } from 'vitest';
import { computeRepCycle, repCycleTotalFrames } from '../repCycle.ts';

describe('computeRepCycle', () => {
  it('throws when repCount is zero, negative, or non-integer', () => {
    expect(() => computeRepCycle(0, 1300, 250, 30)).toThrow();
    expect(() => computeRepCycle(-1, 1300, 250, 30)).toThrow();
    expect(() => computeRepCycle(1.5, 1300, 250, 30)).toThrow();
  });

  it('computes exact frame math for known inputs', () => {
    // holdMs=1000 -> 30 frames, transitionMs=200 -> 6 frames at 30fps
    const cycle = computeRepCycle(2, 1000, 200, 30);
    expect(cycle.holdFrames).toBe(30);
    expect(cycle.transitionFrames).toBe(6);
    expect(cycle.cycleFrames).toBe(72); // 2*30 + 2*6
    expect(cycle.repCount).toBe(2);
  });

  it('computes total frames as cycleFrames * repCount, independently verified', () => {
    const cycle = computeRepCycle(3, 1000, 200, 30);
    expect(repCycleTotalFrames(cycle)).toBe(216); // 72 * 3
    expect(repCycleTotalFrames(cycle)).toBe(cycle.cycleFrames * cycle.repCount);
  });
});
