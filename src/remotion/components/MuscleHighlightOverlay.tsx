import React from 'react';
import { POSE_STAGE } from './PoseImage.tsx';
import { colors } from '../theme/tokens.ts';

export interface MuscleHighlightRegion {
  /** Normalized (0-1) position/size within the pose's bounding box, not the
   * full canvas — same coordinate space regardless of canvas resolution. */
  x: number;
  y: number;
  width: number;
  height: number;
  color?: string;
}

export interface MuscleHighlightOverlayProps {
  region: MuscleHighlightRegion;
}

/** The "target muscle" callout from the reference video (chest highlighted
 * in a contrasting red/coral tint on the cold-open hero shot) — the hook
 * mechanic flagged as a real performance driver, not just a style detail.
 * Aligns to PoseImage's POSE_STAGE box so it tracks the character exactly. */
export const MuscleHighlightOverlay: React.FC<MuscleHighlightOverlayProps> = ({ region }) => {
  const { x, y, width, height, color = colors.repRed } = region;
  return (
    <div
      style={{
        position: 'absolute',
        left: POSE_STAGE.left,
        top: POSE_STAGE.top,
        width: POSE_STAGE.size,
        height: POSE_STAGE.size,
        transform: 'translate(-50%, -50%)',
      }}
    >
      <div
        style={{
          position: 'absolute',
          left: `${x * 100}%`,
          top: `${y * 100}%`,
          width: `${width * 100}%`,
          height: `${height * 100}%`,
          backgroundColor: color,
          borderRadius: '50%',
          opacity: 0.55,
          mixBlendMode: 'multiply',
        }}
      />
    </div>
  );
};
