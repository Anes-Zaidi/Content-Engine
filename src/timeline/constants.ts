export interface TimelineConfig {
  fps: number;
  /** Display time for a single word in a kineticWord scene. */
  msPerWord: number;
  /** Clean hold time at each pose extreme (top or bottom) in an exerciseDemo cycle. */
  holdMs: number;
  /** Crossfade + ghost-trail time between pose extremes. */
  transitionMs: number;
  /** Default coldOpen duration when a scene doesn't override it (and no
   * voiceover is present — voiceover duration wins when both exist). */
  coldOpenSeconds: number;
  /** Reading pace for staticSlide body copy — deliberately much faster than
   * msPerWord, since this is "time to read a held paragraph," not a
   * one-word-at-a-time dramatic reveal. ~215 wpm. */
  readingMsPerWord: number;
  /** Minimum staticSlide hold time even when body/headline word count would
   * compute a shorter duration (e.g. a cover slide with just a headline). */
  staticSlideMinSeconds: number;
}

/**
 * Starting values approximated from the reference-video timing analysis
 * (e.g. ~1.2s hook / ~2 words =~ 600ms/word). Treat these as a first pass to
 * tune by eye in Remotion Studio, not measured ground truth.
 */
export const DEFAULT_TIMELINE_CONFIG: TimelineConfig = {
  fps: 30,
  msPerWord: 600,
  holdMs: 1300,
  transitionMs: 250,
  coldOpenSeconds: 3,
  readingMsPerWord: 280,
  staticSlideMinSeconds: 2,
};

/**
 * Frames a kineticWord's pop-in opacity animation takes to reach full
 * visibility (see KineticWordScene). Shared with the Timeline Compiler so
 * a scene's `restFrame` (used for PNG export) never lands mid pop-in,
 * which would otherwise snapshot a still-transparent word.
 */
export const WORD_POP_IN_FRAMES = 4;
