import { describe, expect, it } from 'vitest';
import { getCyclePhase } from '../repCyclePhase.ts';

// Matches the golden-timeline squat cycle: holdFrames=39, transitionFrames=8, cycleFrames=94
const HOLD = 39;
const TRANSITION = 8;
const CYCLE = 2 * HOLD + 2 * TRANSITION; // 94

describe('getCyclePhase', () => {
  it('has zero ghost opacity throughout the top-hold phase, never bleeding in', () => {
    expect(getCyclePhase(0, HOLD, TRANSITION).ghostOpacity).toBe(0);
    expect(getCyclePhase(HOLD - 1, HOLD, TRANSITION).ghostOpacity).toBe(0);
  });

  it('identifies top-hold correctly: same pose in/out, not a transition', () => {
    const phase = getCyclePhase(0, HOLD, TRANSITION);
    expect(phase).toMatchObject({ outgoingPose: 'top', incomingPose: 'top', isTransition: false, outgoingOpacity: 0, incomingOpacity: 1 });
  });

  it('starts the top->bottom transition exactly at frame=holdFrames with peak ghost', () => {
    const phase = getCyclePhase(HOLD, HOLD, TRANSITION);
    expect(phase.isTransition).toBe(true);
    expect(phase.outgoingPose).toBe('top');
    expect(phase.incomingPose).toBe('bottom');
    expect(phase.outgoingOpacity).toBe(1);
    expect(phase.incomingOpacity).toBe(0);
    expect(phase.ghostOpacity).toBeGreaterThan(0);
  });

  it('has zero ghost opacity throughout the bottom-hold phase', () => {
    const bottomHoldStart = HOLD + TRANSITION;
    const bottomHoldEnd = 2 * HOLD + TRANSITION;
    expect(getCyclePhase(bottomHoldStart, HOLD, TRANSITION)).toMatchObject({
      outgoingPose: 'bottom',
      incomingPose: 'bottom',
      isTransition: false,
      ghostOpacity: 0,
    });
    expect(getCyclePhase(bottomHoldEnd - 1, HOLD, TRANSITION).ghostOpacity).toBe(0);
  });

  it('starts the bottom->top transition exactly at frame=2*holdFrames+transitionFrames', () => {
    const bottomToTopStart = 2 * HOLD + TRANSITION;
    const phase = getCyclePhase(bottomToTopStart, HOLD, TRANSITION);
    expect(phase.isTransition).toBe(true);
    expect(phase.outgoingPose).toBe('bottom');
    expect(phase.incomingPose).toBe('top');
    expect(phase.ghostOpacity).toBeGreaterThan(0);
  });

  it('ghost opacity decays to 0 by the end of each transition window', () => {
    const lastTransitionFrame = HOLD + TRANSITION - 1;
    const phase = getCyclePhase(lastTransitionFrame, HOLD, TRANSITION);
    expect(phase.ghostOpacity).toBeCloseTo(0.35 * (1 / TRANSITION), 5);
    expect(phase.ghostOpacity).toBeLessThan(0.1);
  });

  it('wraps around correctly: the frame after the last frame of the cycle matches frame 0', () => {
    const atWrap = getCyclePhase(CYCLE, HOLD, TRANSITION);
    const atZero = getCyclePhase(0, HOLD, TRANSITION);
    expect(atWrap).toEqual(atZero);
  });

  it('the last frame of the cycle is still mid bottom->top transition, approaching top', () => {
    const phase = getCyclePhase(CYCLE - 1, HOLD, TRANSITION);
    expect(phase.isTransition).toBe(true);
    expect(phase.incomingPose).toBe('top');
    expect(phase.incomingOpacity).toBeGreaterThan(0.5);
    expect(phase.incomingOpacity).toBeLessThan(1);
  });

  it('opacity never exceeds [0, 1] across a full cycle sweep', () => {
    for (let frame = 0; frame < CYCLE; frame++) {
      const phase = getCyclePhase(frame, HOLD, TRANSITION);
      expect(phase.outgoingOpacity).toBeGreaterThanOrEqual(0);
      expect(phase.outgoingOpacity).toBeLessThanOrEqual(1);
      expect(phase.incomingOpacity).toBeGreaterThanOrEqual(0);
      expect(phase.incomingOpacity).toBeLessThanOrEqual(1);
      expect(phase.ghostOpacity).toBeGreaterThanOrEqual(0);
      expect(phase.ghostOpacity).toBeLessThanOrEqual(0.35);
    }
  });
});
