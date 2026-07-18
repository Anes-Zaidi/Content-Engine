import { msToFrames } from './wordTiming.ts';
import type { CompiledRepCycle } from './types.ts';

/** cycleFrames = 2*holdFrames + 2*transitionFrames: top-hold, top->bottom
 * transition, bottom-hold, bottom->top transition. */
export function computeRepCycle(
  repCount: number,
  holdMs: number,
  transitionMs: number,
  fps: number,
): CompiledRepCycle {
  if (!Number.isInteger(repCount) || repCount <= 0) {
    throw new Error('computeRepCycle: repCount must be a positive integer');
  }
  const holdFrames = msToFrames(holdMs, fps);
  const transitionFrames = msToFrames(transitionMs, fps);
  const cycleFrames = 2 * holdFrames + 2 * transitionFrames;
  return { holdFrames, transitionFrames, cycleFrames, repCount };
}

export function repCycleTotalFrames(cycle: CompiledRepCycle): number {
  return cycle.cycleFrames * cycle.repCount;
}
