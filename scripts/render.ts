/**
 * CLI: content JSON -> mp4 (via Remotion) + per-scene rest-frame PNGs.
 *
 * Usage: npm run render -- <content.json> [--locale=en|es|fr]
 *
 * This is the one place raw author/LLM-produced JSON crosses into the
 * deterministic system, so it's also the one validation gate: malformed
 * content fails fast here with a readable error, never mid-render.
 */
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { bundle } from '@remotion/bundler';
import { renderMedia, renderStill, selectComposition } from '@remotion/renderer';
import { ContentDocumentSchema } from '../src/schema/content.ts';
import { compileTimeline } from '../src/timeline/compiler.ts';
import { DEFAULT_TIMELINE_CONFIG } from '../src/timeline/constants.ts';
import { resolveVoiceovers, type VoiceoverManifest } from '../src/voiceover/resolveVoiceovers.ts';
import { createTtsProviderFromEnv } from '../src/voiceover/elevenLabsProvider.ts';
import type { Locale } from '../src/schema/localizedText.ts';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ENTRY_POINT = join(__dirname, '..', 'src', 'remotion', 'index.ts');
const OUT_ROOT = join(__dirname, '..', 'out');
const COMPOSITION_ID = 'ContentVideo';

function parseArgs(argv: string[]): { contentPath: string; locale: Locale } {
  const [contentPath, ...rest] = argv;
  if (!contentPath) {
    console.error('Usage: npm run render -- <content.json> [--locale=en|es|fr]');
    process.exit(1);
  }
  const localeFlag = rest.find((arg) => arg.startsWith('--locale='));
  const locale = (localeFlag ? localeFlag.split('=')[1] : 'en') as Locale;
  if (!['en', 'es', 'fr'].includes(locale)) {
    console.error(`Invalid --locale value "${locale}" — expected en, es, or fr`);
    process.exit(1);
  }
  return { contentPath, locale };
}

async function main() {
  const { contentPath, locale } = parseArgs(process.argv.slice(2));

  if (!existsSync(contentPath)) {
    console.error(`Content file not found: ${contentPath}`);
    process.exit(1);
  }

  let rawJson: unknown;
  try {
    rawJson = JSON.parse(readFileSync(contentPath, 'utf-8'));
  } catch (err) {
    console.error(`Failed to parse ${contentPath} as JSON:`);
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  }

  const parsed = ContentDocumentSchema.safeParse(rawJson);
  if (!parsed.success) {
    console.error(`${contentPath} does not match the ContentDocument schema:`);
    for (const issue of parsed.error.issues) {
      console.error(`  - ${issue.path.join('.')}: ${issue.message}`);
    }
    process.exit(1);
  }
  const doc = parsed.data;

  const needsVoiceover = doc.scenes.some((scene) => scene.sceneType === 'coldOpen' && scene.voiceover !== undefined);
  let voiceoverManifest: VoiceoverManifest = {};
  if (needsVoiceover) {
    console.log('Generating voiceover audio...');
    const provider = createTtsProviderFromEnv(); // throws a clear, actionable error if the key/voice env vars are missing
    voiceoverManifest = await resolveVoiceovers(doc, locale, provider);
  }

  // Voiceover audio must exist in public/audio/ *before* bundle() runs, since
  // Remotion copies/symlinks the public folder at bundle time.
  const timeline = compileTimeline(doc, DEFAULT_TIMELINE_CONFIG, voiceoverManifest);
  const inputProps = { timeline, locale };

  const outDir = join(OUT_ROOT, doc.id);
  mkdirSync(outDir, { recursive: true });

  console.log(`Bundling ${ENTRY_POINT}...`);
  const serveUrl = await bundle({ entryPoint: ENTRY_POINT, onProgress: () => {} });

  console.log(`Selecting composition "${COMPOSITION_ID}"...`);
  const composition = await selectComposition({ serveUrl, id: COMPOSITION_ID, inputProps });

  const mp4Path = join(outDir, `${doc.id}.mp4`);
  console.log(`Rendering video -> ${mp4Path}`);
  await renderMedia({
    composition,
    serveUrl,
    codec: 'h264',
    outputLocation: mp4Path,
    inputProps,
  });

  const pngPaths: string[] = [];
  for (const scene of timeline.scenes) {
    const pngPath = join(outDir, `${scene.id}.png`);
    console.log(`Rendering still (scene "${scene.id}", frame ${scene.restFrame}) -> ${pngPath}`);
    await renderStill({
      composition,
      serveUrl,
      output: pngPath,
      frame: scene.restFrame,
      inputProps,
    });
    pngPaths.push(pngPath);
  }

  console.log('\n--- Summary ---');
  console.log(`Document: ${doc.id} (locale: ${locale})`);
  console.log(`Total duration: ${timeline.totalDurationInFrames} frames @ ${timeline.fps}fps (${(timeline.totalDurationInFrames / timeline.fps).toFixed(2)}s)`);
  for (const scene of timeline.scenes) {
    console.log(`  - ${scene.id} (${scene.sceneType}): ${scene.durationInFrames} frames, starts at ${scene.startFrame}`);
  }
  console.log(`Video: ${mp4Path}`);
  console.log(`Stills: ${pngPaths.join(', ')}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
