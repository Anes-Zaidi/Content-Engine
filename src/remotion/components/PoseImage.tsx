import React from 'react';
import { Img } from 'remotion';
import { resolveCharacterAsset } from '../../assets/manifest.ts';

/** Shared bounding box for the pose stage — exported so overlays (e.g.
 * MuscleHighlightOverlay) can align to exactly the same box a PoseImage
 * occupies, without duplicating these numbers. */
export const POSE_STAGE = {
  left: '50%',
  top: '58%',
  size: 640,
} as const;

export interface PoseImageProps {
  assetId: string;
  style?: React.CSSProperties;
}

/** Uses Remotion's <Img>, not a plain <img>, so the renderer waits for the
 * image to load before capturing a frame. */
export const PoseImage: React.FC<PoseImageProps> = ({ assetId, style }) => {
  return (
    <Img
      src={resolveCharacterAsset(assetId)}
      style={{
        position: 'absolute',
        left: POSE_STAGE.left,
        top: POSE_STAGE.top,
        transform: 'translate(-50%, -50%)',
        width: POSE_STAGE.size,
        height: POSE_STAGE.size,
        ...style,
      }}
    />
  );
};
