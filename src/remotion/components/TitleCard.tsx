import React from 'react';
import { resolveText, type Locale, type LocalizedText } from '../../schema/localizedText.ts';
import { colors } from '../theme/tokens.ts';

export interface TitleCardProps {
  headline: LocalizedText;
  subhead?: LocalizedText;
  locale: Locale;
}

/** Pinned, non-animated, upper-third — independent of the pose crossfade
 * happening below it. */
export const TitleCard: React.FC<TitleCardProps> = ({ headline, subhead, locale }) => {
  return (
    <div style={{ position: 'absolute', top: '18%', left: 0, right: 0, textAlign: 'center', padding: '0 72px' }}>
      <div
        style={{
          fontFamily: '"Archivo Black", Impact, sans-serif',
          fontWeight: 900,
          fontSize: 72,
          textTransform: 'uppercase',
          color: colors.voidInk,
        }}
      >
        {resolveText(headline, locale)}
      </div>
      {subhead ? (
        <div
          style={{
            marginTop: 12,
            fontFamily: '"Archivo Black", Impact, sans-serif',
            fontWeight: 700,
            fontSize: 36,
            textTransform: 'uppercase',
            color: colors.concrete,
          }}
        >
          {resolveText(subhead, locale)}
        </div>
      ) : null}
    </div>
  );
};
