import React from 'react';
import { z } from 'zod';
import { AbsoluteFill, Audio } from 'remotion';
import { BackgroundTokenSchema, MuscleHighlightRegionSchema } from '../../schema/scene.ts';
import { backgroundColors } from '../theme/tokens.ts';
import { PoseImage } from '../components/PoseImage.tsx';
import { MuscleHighlightOverlay } from '../components/MuscleHighlightOverlay.tsx';
import { resolveAudioAsset } from '../../assets/manifest.ts';

export const ColdOpenScenePropsSchema = z.object({
  characterAssetId: z.string(),
  background: BackgroundTokenSchema,
  muscleHighlight: MuscleHighlightRegionSchema.optional(),
  voiceoverAudioAssetId: z.string().optional(),
});

export type ColdOpenSceneProps = z.infer<typeof ColdOpenScenePropsSchema>;

/** Static hero shot, held for the scene's full duration — no on-screen
 * text by default; the hook is carried by voiceover (when present) and/or
 * the muscle-highlight callout, matching the reference video. */
export const ColdOpenScene: React.FC<ColdOpenSceneProps> = ({
  characterAssetId,
  background,
  muscleHighlight,
  voiceoverAudioAssetId,
}) => {
  return (
    <AbsoluteFill style={{ backgroundColor: backgroundColors[background] }}>
      <PoseImage assetId={characterAssetId} style={{ opacity: 1 }} />
      {muscleHighlight ? <MuscleHighlightOverlay region={muscleHighlight} /> : null}
      {voiceoverAudioAssetId ? <Audio src={resolveAudioAsset(voiceoverAudioAssetId)} /> : null}
    </AbsoluteFill>
  );
};
