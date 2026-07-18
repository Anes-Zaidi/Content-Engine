import type { CompiledWordBeat } from '../../timeline/types.ts';

/** Pure lookup, kept separate from the component so it's unit-testable
 * without rendering anything. */
export function findActiveWord(
  frame: number,
  words: CompiledWordBeat[],
): CompiledWordBeat | undefined {
  return words.find((word) => frame >= word.startFrame && frame < word.startFrame + word.durationInFrames);
}
