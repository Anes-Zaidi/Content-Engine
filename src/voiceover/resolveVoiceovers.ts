import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseBuffer } from 'music-metadata';
import type { ContentDocument } from '../schema/content.ts';
import { resolveText, type Locale } from '../schema/localizedText.ts';
import type { TtsProvider } from './ttsProvider.ts';

const __dirname = dirname(fileURLToPath(import.meta.url));
export const PUBLIC_AUDIO_DIR = join(__dirname, '..', '..', 'public', 'audio');

export interface VoiceoverEntry {
  /** Asset id resolvable via assets/manifest.ts's resolveAudioAsset(). */
  audioAssetId: string;
  durationMs: number;
}

/** Keyed by scene id. */
export type VoiceoverManifest = Record<string, VoiceoverEntry>;

/**
 * Generates voiceover audio for every coldOpen scene that has a
 * `voiceover` field, writes it into public/audio/ (so Remotion's
 * staticFile() can serve it, same pattern as public/characters/), and
 * returns each clip's duration so the Timeline Compiler can size the
 * scene to the audio instead of a fixed default.
 *
 * A no-op (no network calls, no API key required) when nothing in the
 * document actually needs a voiceover — existing text-only content keeps
 * rendering without ELEVENLABS_API_KEY set.
 */
export async function resolveVoiceovers(
  doc: ContentDocument,
  locale: Locale,
  provider: TtsProvider,
  outputDir: string = PUBLIC_AUDIO_DIR,
): Promise<VoiceoverManifest> {
  const manifest: VoiceoverManifest = {};

  const scenesNeedingVoiceover = doc.scenes.filter(
    (scene) => scene.sceneType === 'coldOpen' && scene.voiceover !== undefined,
  );
  if (scenesNeedingVoiceover.length === 0) {
    return manifest;
  }

  mkdirSync(outputDir, { recursive: true });

  for (const scene of scenesNeedingVoiceover) {
    if (scene.sceneType !== 'coldOpen' || !scene.voiceover) continue; // narrows for TS; filter already guarantees this

    const text = resolveText(scene.voiceover, locale);
    const { audioBuffer } = await provider.synthesize(text, locale);

    const audioAssetId = `vo-${scene.id}-${locale}`;
    writeFileSync(join(outputDir, `${audioAssetId}.mp3`), audioBuffer);

    const metadata = await parseBuffer(audioBuffer, 'audio/mpeg');
    const durationMs = Math.round((metadata.format.duration ?? 0) * 1000);
    if (durationMs <= 0) {
      throw new Error(
        `resolveVoiceovers: could not determine audio duration for scene "${scene.id}" — got ${durationMs}ms`,
      );
    }

    manifest[scene.id] = { audioAssetId, durationMs };
  }

  return manifest;
}
