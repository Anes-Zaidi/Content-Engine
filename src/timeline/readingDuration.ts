import type { LocalizedText } from '../schema/localizedText.ts';
import { msToFrames } from './wordTiming.ts';

function countWords(text: string): number {
  const trimmed = text.trim();
  return trimmed.length === 0 ? 0 : trimmed.split(/\s+/).length;
}

/**
 * Duration for a staticSlide, derived from how long its text takes to read,
 * not hand-authored. Word count is computed from the `en` variant as a
 * single canonical baseline across all locales (a simplification — a much
 * longer French/Spanish paragraph could in principle need more hold time
 * than this gives it; revisit if that turns out to matter in practice).
 */
export function computeReadingDurationFrames(
  texts: Array<LocalizedText | undefined>,
  readingMsPerWord: number,
  minSeconds: number,
  fps: number,
): number {
  const totalWords = texts.reduce((sum, text) => sum + (text ? countWords(text.en) : 0), 0);
  const readingFrames = msToFrames(totalWords * readingMsPerWord, fps);
  const minFrames = msToFrames(minSeconds * 1000, fps);
  return Math.max(readingFrames, minFrames);
}
