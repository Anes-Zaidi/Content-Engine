import type { LocalizedText } from '../schema/localizedText.ts';
import type { CompiledWordBeat } from './types.ts';

export function msToFrames(ms: number, fps: number): number {
  return Math.round((ms / 1000) * fps);
}

/** Sequential, non-overlapping, equal-length windows, one per word. */
export function computeWordTiming(
  words: LocalizedText[],
  msPerWord: number,
  fps: number,
): CompiledWordBeat[] {
  if (words.length === 0) {
    throw new Error('computeWordTiming: a kineticWord scene must have at least one word');
  }
  const durationInFrames = msToFrames(msPerWord, fps);
  return words.map((text, index) => ({
    text,
    startFrame: index * durationInFrames,
    durationInFrames,
  }));
}
