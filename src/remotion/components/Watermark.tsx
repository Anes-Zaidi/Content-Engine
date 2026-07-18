import React from 'react';
import { colors } from '../theme/tokens.ts';

export interface WatermarkProps {
  text: string;
}

/** The one deliberate addition versus the (unbranded) reference video —
 * anti-reupload / recognition, per the earlier pipeline audit. */
export const Watermark: React.FC<WatermarkProps> = ({ text }) => {
  return (
    <div
      style={{
        position: 'absolute',
        left: 48,
        bottom: 48,
        fontFamily: 'Inter, sans-serif',
        fontSize: 28,
        color: colors.concrete,
      }}
    >
      {text}
    </div>
  );
};
