import type { Scene } from '../schema/scene.ts';
import type { ContentDocument } from '../schema/content.ts';
import type { TimelineConfig } from './constants.ts';
import { DEFAULT_TIMELINE_CONFIG, WORD_POP_IN_FRAMES } from './constants.ts';
import { computeWordTiming, msToFrames } from './wordTiming.ts';
import { computeRepCycle, repCycleTotalFrames } from './repCycle.ts';
import { computeReadingDurationFrames } from './readingDuration.ts';
import type { CompiledScene, CompiledTimeline } from './types.ts';
import type { VoiceoverManifest } from '../voiceover/resolveVoiceovers.ts';

const VIDEO_WIDTH = 1080;
const VIDEO_HEIGHT = 1920;
const EMPTY_VOICEOVER_MANIFEST: VoiceoverManifest = {};

function compileScene(
  scene: Scene,
  startFrame: number,
  config: TimelineConfig,
  voiceoverManifest: VoiceoverManifest,
): CompiledScene {
  switch (scene.sceneType) {
    case 'coldOpen': {
      // Voiceover duration wins when present — the whole point of a VO
      // cold open is that the audio carries the hook, so the scene has to
      // last exactly as long as the clip, not a hand-picked default.
      const voiceover = voiceoverManifest[scene.id];
      const durationInFrames = voiceover
        ? msToFrames(voiceover.durationMs, config.fps)
        : msToFrames((scene.durationSeconds ?? config.coldOpenSeconds) * 1000, config.fps);
      return {
        id: scene.id,
        sceneType: 'coldOpen',
        background: scene.background,
        characterAssetId: scene.characterAssetId,
        muscleHighlight: scene.muscleHighlight,
        voiceoverAudioAssetId: voiceover?.audioAssetId,
        startFrame,
        durationInFrames,
        restFrame: startFrame,
      };
    }
    case 'kineticWord': {
      const words = computeWordTiming(scene.words, config.msPerWord, config.fps);
      const firstWord = words[0];
      const lastWord = words[words.length - 1];
      const durationInFrames = lastWord.startFrame + lastWord.durationInFrames;
      // Land after the pop-in completes (clamped inside the word's own
      // window) so the still export never snapshots a transparent word.
      const restOffset = Math.min(WORD_POP_IN_FRAMES, firstWord.durationInFrames - 1);
      return {
        id: scene.id,
        sceneType: 'kineticWord',
        background: scene.background,
        words,
        startFrame,
        durationInFrames,
        restFrame: startFrame + firstWord.startFrame + restOffset,
      };
    }
    case 'exerciseDemo': {
      const cycle = computeRepCycle(scene.repCount, config.holdMs, config.transitionMs, config.fps);
      const durationInFrames = repCycleTotalFrames(cycle);
      return {
        id: scene.id,
        sceneType: 'exerciseDemo',
        background: scene.background,
        exercise: scene.exercise,
        posePair: scene.posePair,
        titleCard: scene.titleCard,
        cycle,
        startFrame,
        durationInFrames,
        restFrame: startFrame + Math.floor(cycle.holdFrames / 2),
      };
    }
    case 'staticSlide': {
      const durationInFrames = computeReadingDurationFrames(
        [scene.headline, scene.subhead, scene.body],
        config.readingMsPerWord,
        config.staticSlideMinSeconds,
        config.fps,
      );
      return {
        id: scene.id,
        sceneType: 'staticSlide',
        background: scene.background,
        characterAssetId: scene.characterAssetId,
        headline: scene.headline,
        subhead: scene.subhead,
        body: scene.body,
        startFrame,
        durationInFrames,
        restFrame: startFrame,
      };
    }
    default: {
      const exhaustiveCheck: never = scene;
      throw new Error(`compileScene: unhandled sceneType ${JSON.stringify(exhaustiveCheck)}`);
    }
  }
}

export function compileTimeline(
  doc: ContentDocument,
  config: TimelineConfig = DEFAULT_TIMELINE_CONFIG,
  voiceoverManifest: VoiceoverManifest = EMPTY_VOICEOVER_MANIFEST,
): CompiledTimeline {
  const scenes: CompiledScene[] = [];
  let cursorFrame = 0;
  for (const scene of doc.scenes) {
    const compiled = compileScene(scene, cursorFrame, config, voiceoverManifest);
    scenes.push(compiled);
    cursorFrame += compiled.durationInFrames;
  }
  return {
    fps: config.fps,
    width: VIDEO_WIDTH,
    height: VIDEO_HEIGHT,
    totalDurationInFrames: cursorFrame,
    watermark: doc.watermark,
    scenes,
  };
}
