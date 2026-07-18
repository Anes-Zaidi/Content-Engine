import { staticFile } from 'remotion';

/**
 * Maps stable asset ids (referenced from content JSON `posePair`/
 * `characterAssetId` fields) to their file in public/characters/.
 *
 * This indirection is the seam where real Midjourney-generated character
 * art gets swapped in later: drop identically-named files into
 * public/characters/, no component or schema code changes required.
 */
const CHARACTER_ASSET_IDS = [
  'squat-good-top',
  'squat-good-bottom',
  'pushup-good-top',
  'pushup-good-bottom',
  'squat-bad-knees',
  'squat-bad-shallow',
  'squat-bad-rounded-back',
  'thumbs-up',
] as const;

export type CharacterAssetId = (typeof CHARACTER_ASSET_IDS)[number];

export function resolveCharacterAsset(assetId: string): string {
  if (!CHARACTER_ASSET_IDS.includes(assetId as CharacterAssetId)) {
    throw new Error(
      `resolveCharacterAsset: unknown asset id "${assetId}" — expected one of ${CHARACTER_ASSET_IDS.join(', ')}`,
    );
  }
  return staticFile(`characters/${assetId}.svg`);
}

/**
 * Audio asset ids are generated per (scene, locale) by resolveVoiceovers,
 * not a fixed curated set like character poses — no closed-set validation
 * here, just the same staticFile()-in-public/ indirection.
 */
export function resolveAudioAsset(assetId: string): string {
  return staticFile(`audio/${assetId}.mp3`);
}
