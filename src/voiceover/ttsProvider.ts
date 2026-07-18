import type { Locale } from '../schema/localizedText.ts';

export interface TtsResult {
  audioBuffer: Buffer;
}

/** Pluggable so a different TTS vendor can be swapped in later without
 * touching resolveVoiceovers or anything downstream of it. */
export interface TtsProvider {
  synthesize(text: string, locale: Locale): Promise<TtsResult>;
}
