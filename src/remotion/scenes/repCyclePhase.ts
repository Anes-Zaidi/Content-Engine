/**
 * Pure phase math for the exercise-demo "ghost trail" rep loop: a title
 * card stays pinned while the character crossfades between a top and
 * bottom keyframe pose, with a blurred/desaturated "ghost" of the outgoing
 * pose during the transition. This is the one animation mechanic the whole
 * reference-video analysis was about — kept as a pure, unit-tested function
 * so the timing can be verified without ever rendering a frame.
 *
 * Cycle order: top-hold -> top->bottom transition (ghost=top) ->
 * bottom-hold -> bottom->top transition (ghost=bottom) -> repeat.
 */
export type PoseKey = 'top' | 'bottom';

export interface CyclePhase {
  outgoingPose: PoseKey;
  incomingPose: PoseKey;
  outgoingOpacity: number;
  incomingOpacity: number;
  ghostOpacity: number;
  isTransition: boolean;
}

const GHOST_PEAK_OPACITY = 0.35;

function rampOpacity(t: number, from: number, to: number, outFrom: number, outTo: number): number {
  if (to <= from) return outTo;
  const ratio = Math.min(1, Math.max(0, (t - from) / (to - from)));
  return outFrom + (outTo - outFrom) * ratio;
}

export function getCyclePhase(frameInCycle: number, holdFrames: number, transitionFrames: number): CyclePhase {
  const cycleFrames = 2 * holdFrames + 2 * transitionFrames;
  const frame = ((frameInCycle % cycleFrames) + cycleFrames) % cycleFrames;

  const topHoldEnd = holdFrames;
  const topToBottomEnd = holdFrames + transitionFrames;
  const bottomHoldEnd = 2 * holdFrames + transitionFrames;

  if (frame < topHoldEnd) {
    return { outgoingPose: 'top', incomingPose: 'top', outgoingOpacity: 0, incomingOpacity: 1, ghostOpacity: 0, isTransition: false };
  }

  if (frame < topToBottomEnd) {
    const localT = frame - topHoldEnd;
    return {
      outgoingPose: 'top',
      incomingPose: 'bottom',
      outgoingOpacity: rampOpacity(localT, 0, transitionFrames, 1, 0),
      incomingOpacity: rampOpacity(localT, 0, transitionFrames, 0, 1),
      ghostOpacity: rampOpacity(localT, 0, transitionFrames, GHOST_PEAK_OPACITY, 0),
      isTransition: true,
    };
  }

  if (frame < bottomHoldEnd) {
    return { outgoingPose: 'bottom', incomingPose: 'bottom', outgoingOpacity: 0, incomingOpacity: 1, ghostOpacity: 0, isTransition: false };
  }

  const localT = frame - bottomHoldEnd;
  return {
    outgoingPose: 'bottom',
    incomingPose: 'top',
    outgoingOpacity: rampOpacity(localT, 0, transitionFrames, 1, 0),
    incomingOpacity: rampOpacity(localT, 0, transitionFrames, 0, 1),
    ghostOpacity: rampOpacity(localT, 0, transitionFrames, GHOST_PEAK_OPACITY, 0),
    isTransition: true,
  };
}
