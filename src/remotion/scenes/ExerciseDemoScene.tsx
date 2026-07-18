import React from 'react';
import { z } from 'zod';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { LocalizedTextSchema } from '../../schema/localizedText.ts';
import { BackgroundTokenSchema } from '../../schema/scene.ts';
import { backgroundColors } from '../theme/tokens.ts';
import { TitleCard } from '../components/TitleCard.tsx';
import { PoseImage } from '../components/PoseImage.tsx';
import { getCyclePhase } from './repCyclePhase.ts';

export const ExerciseDemoScenePropsSchema = z.object({
  posePair: z.object({ top: z.string(), bottom: z.string() }),
  titleCard: z.object({
    headline: LocalizedTextSchema,
    subhead: LocalizedTextSchema.optional(),
  }),
  cycle: z.object({
    holdFrames: z.number(),
    transitionFrames: z.number(),
    cycleFrames: z.number(),
    repCount: z.number(),
  }),
  locale: z.enum(['en', 'es', 'fr']),
  background: BackgroundTokenSchema,
});

export type ExerciseDemoSceneProps = z.infer<typeof ExerciseDemoScenePropsSchema>;

/** The core "premium motion" mechanic from the reference-video analysis:
 * a pinned title card over a character looping between two keyframe poses,
 * with a blurred/desaturated ghost trail of the outgoing pose during each
 * transition. Three layers, back-to-front: ghost, outgoing, incoming. */
export const ExerciseDemoScene: React.FC<ExerciseDemoSceneProps> = ({
  posePair,
  titleCard,
  cycle,
  locale,
  background,
}) => {
  const frame = useCurrentFrame();
  const frameInCycle = frame % cycle.cycleFrames;
  const phase = getCyclePhase(frameInCycle, cycle.holdFrames, cycle.transitionFrames);
  const assetByPose = { top: posePair.top, bottom: posePair.bottom };

  return (
    <AbsoluteFill style={{ backgroundColor: backgroundColors[background] }}>
      <TitleCard headline={titleCard.headline} subhead={titleCard.subhead} locale={locale} />

      {phase.isTransition ? (
        <PoseImage
          assetId={assetByPose[phase.outgoingPose]}
          style={{ opacity: phase.ghostOpacity, filter: 'blur(8px) saturate(0.3)' }}
        />
      ) : null}
      <PoseImage assetId={assetByPose[phase.outgoingPose]} style={{ opacity: phase.outgoingOpacity }} />
      <PoseImage assetId={assetByPose[phase.incomingPose]} style={{ opacity: phase.incomingOpacity }} />
    </AbsoluteFill>
  );
};
