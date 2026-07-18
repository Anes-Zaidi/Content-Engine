import React from 'react';
import { z } from 'zod';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import type { CompiledWordBeat } from '../../timeline/types.ts';
import { LocalizedTextSchema, resolveText, type Locale } from '../../schema/localizedText.ts';
import { BackgroundTokenSchema } from '../../schema/scene.ts';
import { backgroundColors, colors } from '../theme/tokens.ts';
import { findActiveWord } from './findActiveWord.ts';
import { WORD_POP_IN_FRAMES } from '../../timeline/constants.ts';

/** Runtime-validated props schema, per Remotion's <Composition schema={...}>
 * pattern — this is also what makes prop typing work cleanly against
 * <Composition>, and gives Studio scrubbable dev controls for free. */
export const KineticWordScenePropsSchema = z.object({
  words: z.array(
    z.object({
      text: LocalizedTextSchema,
      startFrame: z.number(),
      durationInFrames: z.number(),
    }),
  ) satisfies z.ZodType<CompiledWordBeat[]>,
  locale: z.enum(['en', 'es', 'fr']),
  background: BackgroundTokenSchema,
});

export type KineticWordSceneProps = z.infer<typeof KineticWordScenePropsSchema>;

export const KineticWordScene: React.FC<KineticWordSceneProps> = ({ words, locale, background }) => {
  const frame = useCurrentFrame();
  const activeWord = findActiveWord(frame, words);

  return (
    <AbsoluteFill
      style={{
        backgroundColor: backgroundColors[background],
        justifyContent: 'center',
        alignItems: 'center',
      }}
    >
      {activeWord ? <WordBeat key={activeWord.startFrame} word={activeWord} locale={locale} frame={frame} /> : null}
    </AbsoluteFill>
  );
};

const WordBeat: React.FC<{ word: CompiledWordBeat; locale: Locale; frame: number }> = ({
  word,
  locale,
  frame,
}) => {
  const localFrame = frame - word.startFrame;
  const opacity = interpolate(localFrame, [0, WORD_POP_IN_FRAMES], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <div
      style={{
        opacity,
        fontFamily: '"Archivo Black", Impact, sans-serif',
        fontWeight: 900,
        fontSize: 96,
        textTransform: 'uppercase',
        color: colors.voidInk,
        textAlign: 'center',
        padding: '0 72px',
      }}
    >
      {resolveText(word.text, locale)}
    </div>
  );
};
