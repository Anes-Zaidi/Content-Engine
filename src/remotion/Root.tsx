import React from 'react';
import { Composition } from 'remotion';
import { KineticWordScene, KineticWordScenePropsSchema } from './scenes/KineticWordScene.tsx';
import { ExerciseDemoScene, ExerciseDemoScenePropsSchema } from './scenes/ExerciseDemoScene.tsx';
import { ContentVideo, ContentVideoPropsSchema, calculateContentVideoMetadata } from './compositions/ContentVideo.tsx';
import { computeWordTiming } from '../timeline/wordTiming.ts';
import { computeRepCycle, repCycleTotalFrames } from '../timeline/repCycle.ts';
import { DEFAULT_TIMELINE_CONFIG } from '../timeline/constants.ts';
import { compileTimeline } from '../timeline/compiler.ts';
import { ContentDocumentSchema } from '../schema/content.ts';
import sampleContentRaw from '../content/samples/superset-sample.json';
import threeMistakesContentRaw from '../content/samples/three-mistakes-sample.json';

const sampleTimeline = compileTimeline(ContentDocumentSchema.parse(sampleContentRaw));
const threeMistakesTimeline = compileTimeline(ContentDocumentSchema.parse(threeMistakesContentRaw));

// Harness props for isolated verification of individual scene components,
// independent of a full ContentVideo composition.
const harnessWords = computeWordTiming(
  [{ en: 'THIS' }, { en: 'IS' }, { en: 'YOUR' }, { en: 'SUPERSET' }],
  DEFAULT_TIMELINE_CONFIG.msPerWord,
  DEFAULT_TIMELINE_CONFIG.fps,
);

const squatCycle = computeRepCycle(
  2,
  DEFAULT_TIMELINE_CONFIG.holdMs,
  DEFAULT_TIMELINE_CONFIG.transitionMs,
  DEFAULT_TIMELINE_CONFIG.fps,
);

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="KineticWordHarness"
        component={KineticWordScene}
        schema={KineticWordScenePropsSchema}
        durationInFrames={72}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ words: harnessWords, locale: 'en' as const, background: 'chalk' as const }}
      />
      <Composition
        id="ExerciseDemoHarness"
        component={ExerciseDemoScene}
        schema={ExerciseDemoScenePropsSchema}
        durationInFrames={repCycleTotalFrames(squatCycle)}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{
          posePair: { top: 'squat-good-top', bottom: 'squat-good-bottom' },
          titleCard: { headline: { en: 'BODYWEIGHT SQUAT' } },
          cycle: squatCycle,
          locale: 'en' as const,
          background: 'chalk' as const,
        }}
      />
      <Composition
        id="ContentVideo"
        component={ContentVideo}
        schema={ContentVideoPropsSchema}
        calculateMetadata={calculateContentVideoMetadata}
        durationInFrames={sampleTimeline.totalDurationInFrames}
        fps={sampleTimeline.fps}
        width={sampleTimeline.width}
        height={sampleTimeline.height}
        defaultProps={{ timeline: sampleTimeline, locale: 'en' as const }}
      />
      {/* Studio-preview-only — the render CLI always targets the "ContentVideo"
          id above and overrides its props via inputProps, regardless of which
          content file was passed on the command line. This second entry just
          makes the 3-Mistakes template scrubbable in Studio without a CLI run. */}
      <Composition
        id="ContentVideo-ThreeMistakesPreview"
        component={ContentVideo}
        schema={ContentVideoPropsSchema}
        calculateMetadata={calculateContentVideoMetadata}
        durationInFrames={threeMistakesTimeline.totalDurationInFrames}
        fps={threeMistakesTimeline.fps}
        width={threeMistakesTimeline.width}
        height={threeMistakesTimeline.height}
        defaultProps={{ timeline: threeMistakesTimeline, locale: 'en' as const }}
      />
    </>
  );
};
