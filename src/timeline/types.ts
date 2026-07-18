import type { LocalizedText } from '../schema/localizedText.ts';
import type { BackgroundToken, Exercise, MuscleHighlightRegion } from '../schema/scene.ts';

interface CompiledSceneBase {
  id: string;
  background: BackgroundToken;
  /** Absolute frame index in the full composition timeline. */
  startFrame: number;
  durationInFrames: number;
  /** Absolute frame index of a representative "clean hold" frame, used for
   * still-frame (carousel PNG) export. Never lands mid-transition. */
  restFrame: number;
}

export interface CompiledWordBeat {
  text: LocalizedText;
  /** Scene-relative frame offset. */
  startFrame: number;
  durationInFrames: number;
}

export interface CompiledColdOpenScene extends CompiledSceneBase {
  sceneType: 'coldOpen';
  characterAssetId: string;
  muscleHighlight?: MuscleHighlightRegion;
  /** Resolvable via assets/manifest.ts's resolveAudioAsset(). Present only
   * when a voiceover was actually generated for this scene. */
  voiceoverAudioAssetId?: string;
}

export interface CompiledKineticWordScene extends CompiledSceneBase {
  sceneType: 'kineticWord';
  words: CompiledWordBeat[];
}

export interface CompiledRepCycle {
  holdFrames: number;
  transitionFrames: number;
  /** Frames for one full top-hold -> bottom-hold -> top-hold loop. */
  cycleFrames: number;
  repCount: number;
}

export interface CompiledExerciseDemoScene extends CompiledSceneBase {
  sceneType: 'exerciseDemo';
  exercise: Exercise;
  posePair: { top: string; bottom: string };
  titleCard: { headline: LocalizedText; subhead?: LocalizedText };
  cycle: CompiledRepCycle;
}

export interface CompiledStaticSlideScene extends CompiledSceneBase {
  sceneType: 'staticSlide';
  characterAssetId: string;
  headline: LocalizedText;
  subhead?: LocalizedText;
  body?: LocalizedText;
}

export type CompiledScene =
  | CompiledColdOpenScene
  | CompiledKineticWordScene
  | CompiledExerciseDemoScene
  | CompiledStaticSlideScene;

export interface CompiledTimeline {
  fps: number;
  width: number;
  height: number;
  totalDurationInFrames: number;
  watermark?: { text: string };
  scenes: CompiledScene[];
}
