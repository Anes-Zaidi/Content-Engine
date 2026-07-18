import type { Locale } from '../schema/localizedText.ts';
import type { TtsProvider, TtsResult } from './ttsProvider.ts';

const ELEVENLABS_API_BASE = 'https://api.elevenlabs.io/v1';

export class ElevenLabsProvider implements TtsProvider {
  constructor(
    private readonly apiKey: string,
    private readonly voiceId: string,
  ) {}

  async synthesize(text: string, _locale: Locale): Promise<TtsResult> {
    const response = await fetch(`${ELEVENLABS_API_BASE}/text-to-speech/${this.voiceId}`, {
      method: 'POST',
      headers: {
        'xi-api-key': this.apiKey,
        'Content-Type': 'application/json',
      },
      // eleven_multilingual_v2 covers en/es/fr from the same endpoint —
      // ElevenLabs infers the language from the text itself.
      body: JSON.stringify({ text, model_id: 'eleven_multilingual_v2' }),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      throw new Error(`ElevenLabs TTS request failed (${response.status}): ${errorBody}`);
    }

    const arrayBuffer = await response.arrayBuffer();
    return { audioBuffer: Buffer.from(arrayBuffer) };
  }
}

/** Reads ELEVENLABS_API_KEY / ELEVENLABS_VOICE_ID from the environment.
 * Throws a clear, actionable error rather than letting a missing key
 * surface as an opaque fetch failure mid-render. */
export function createTtsProviderFromEnv(): TtsProvider {
  const apiKey = process.env.ELEVENLABS_API_KEY;
  const voiceId = process.env.ELEVENLABS_VOICE_ID;

  if (!apiKey) {
    throw new Error(
      'ELEVENLABS_API_KEY is not set. Get a key from elevenlabs.io and set it in your environment before ' +
        'rendering content that includes a coldOpen voiceover.',
    );
  }
  if (!voiceId) {
    throw new Error(
      'ELEVENLABS_VOICE_ID is not set. Pick a voice at elevenlabs.io/app/voice-library and set its id as ' +
        'ELEVENLABS_VOICE_ID.',
    );
  }
  return new ElevenLabsProvider(apiKey, voiceId);
}
