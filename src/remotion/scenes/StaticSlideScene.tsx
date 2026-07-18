import React from 'react';
import { z } from 'zod';
import { AbsoluteFill } from 'remotion';
import { LocalizedTextSchema, resolveText } from '../../schema/localizedText.ts';
import { BackgroundTokenSchema } from '../../schema/scene.ts';
import { backgroundColors, colors } from '../theme/tokens.ts';
import { TitleCard } from '../components/TitleCard.tsx';
import { PoseImage } from '../components/PoseImage.tsx';

export const StaticSlideScenePropsSchema = z.object({
  characterAssetId: z.string(),
  headline: LocalizedTextSchema,
  subhead: LocalizedTextSchema.optional(),
  body: LocalizedTextSchema.optional(),
  locale: z.enum(['en', 'es', 'fr']),
  background: BackgroundTokenSchema,
});

export type StaticSlideSceneProps = z.infer<typeof StaticSlideScenePropsSchema>;

/** Single static pose + headline/subhead/body — the "3 Mistakes" narrative
 * building block. No animation beyond what PoseImage/TitleCard already do;
 * body copy relies on ordinary CSS wrapping, unlike the original Pillow
 * pipeline's manual wrap_text() — the browser handles this for free. */
export const StaticSlideScene: React.FC<StaticSlideSceneProps> = ({
  characterAssetId,
  headline,
  subhead,
  body,
  locale,
  background,
}) => {
  return (
    <AbsoluteFill style={{ backgroundColor: backgroundColors[background] }}>
      <TitleCard headline={headline} subhead={subhead} locale={locale} />
      <PoseImage assetId={characterAssetId} style={{ opacity: 1 }} />
      {body ? (
        <div
          style={{
            position: 'absolute',
            left: 72,
            right: 72,
            bottom: '14%',
            fontFamily: 'Inter, sans-serif',
            fontSize: 34,
            lineHeight: 1.35,
            textAlign: 'center',
            color: colors.voidInk,
          }}
        >
          {resolveText(body, locale)}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
