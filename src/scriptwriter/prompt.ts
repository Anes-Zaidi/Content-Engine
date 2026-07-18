import { readFileSync } from 'node:fs';

const SUPERSET_EXAMPLE_PATH = new URL('../content/samples/superset-sample.json', import.meta.url);
const THREE_MISTAKES_EXAMPLE_PATH = new URL('../content/samples/three-mistakes-sample.json', import.meta.url);

export type ScriptTemplate = 'threeMistakes' | 'superset';

/** Every pose asset that actually exists today (still placeholders — see
 * public/characters/). Keep this in sync with assets/manifest.ts's
 * CHARACTER_ASSET_IDS by hand for now; it's a short, rarely-changing list. */
const CHARACTER_ASSET_IDS = [
  'squat-good-top',
  'squat-good-bottom',
  'pushup-good-top',
  'pushup-good-bottom',
  'squat-bad-knees',
  'squat-bad-shallow',
  'squat-bad-rounded-back',
  'thumbs-up',
];

/** Only good-form pairs exist — no posePair for a "bad form" exerciseDemo,
 * since those poses were only ever generated as single staticSlide assets. */
const EXERCISE_DEMO_POSE_PAIRS = ['squat-good-top / squat-good-bottom', 'pushup-good-top / pushup-good-bottom'];

const SHARED_RULES = `You write structured content JSON for ScrollGains' automated fitness-content video engine. Output ONLY the JSON document — no markdown code fences, no commentary before or after, no explanation.

## Brand voice
- Early content is pure educational value — never mention the ScrollGains app, never include a hard sales pitch.
- Honest, direct, slightly blunt tone. No hype, no "amazing life-changing" language, no emoji.
- Headlines are ALL CAPS, punchy, under ~6 words.
- Close on a soft "follow for more" style line, not a call to download anything.

## Hard constraints
- Every "characterAssetId" value, and every "posePair.top"/"posePair.bottom" value, MUST be exactly one of: ${CHARACTER_ASSET_IDS.join(', ')}. Never invent a new asset id — if the ideal pose doesn't exist in this list, pick the closest real one.
- exerciseDemo scenes may only use these exact pose pairs (never mix top/bottom from different pairs): ${EXERCISE_DEMO_POSE_PAIRS.join(', ')}.
- "exercise" is exactly "squat" or "pushup" — no other exercise types exist in this system (walking is explicitly out of scope).
- Every LocalizedText object (e.g. {"en": "..."}) should have ONLY the "en" key populated. Never add "es"/"fr" yourself — translation is a separate pass.
- Every scene needs a unique "id": short, kebab-case, descriptive (e.g. "mistake-1", "squat-demo").
- The document needs a top-level "id" (kebab-case, unique, descriptive of the topic) and a "watermark": {"text": "@scrollgains"}.`;

function readExample(path: URL): string {
  return readFileSync(path, 'utf-8').trim();
}

function threeMistakesInstructions(): string {
  return `## Template: threeMistakes

A carousel-style narrative: cover -> 3 mistakes -> fix -> close. Every scene is "staticSlide" (single pose + headline + optional subhead + optional body paragraph). Alternate "background" chalk/secondary/chalk/secondary/... per scene, in order — this is a carousel-rhythm format, not continuous video.

Scene order and content:
1. Cover — headline states the problem, "body" is a short one-line subtitle (e.g. "3 mistakes killing your progress"). No "subhead".
2. Mistake 1 — headline "MISTAKE #1", "subhead" is a short all-caps label for the specific error, "body" is 1-2 sentences explaining why it matters.
3. Mistake 2 — same shape as Mistake 1.
4. Mistake 3 — same shape as Mistake 1.
5. Fix — headline "DO THIS INSTEAD", "body" is a short imperative checklist-style sentence. No "subhead".
6. Close — headline is a soft "save/follow" line, "body" is "Follow for more form breakdowns" or similar. No "subhead". Use "thumbs-up" as the character here.

Reference example (a real, already-shipped document in this exact shape):

${readExample(THREE_MISTAKES_EXAMPLE_PATH)}`;
}

function supersetInstructions(): string {
  return `## Template: superset

A short continuous video: cold open -> kinetic-word hook -> 2-4 exerciseDemo scenes -> kinetic-word closer. Keep "background" the SAME value on every scene (matches the reference video's continuous-background convention — do not alternate here, unlike threeMistakes).

Scene order and content:
1. coldOpen — a static hero shot. Optionally include "muscleHighlight" (a normalized 0-1 region over the character's chest, e.g. {"x": 0.4, "y": 0.25, "width": 0.2, "height": 0.28}) as a target-muscle callout, and/or "voiceover": {"en": "..."} — one punchy spoken sentence carrying the hook, since this scene has no on-screen text. Only include "voiceover" if asked for a voiced/narrated video.
2. kineticWord (hook) — 2-4 short words revealed one at a time building to the topic, e.g. "THIS" / "IS" / "YOUR" / "SUPERSET".
3-N. exerciseDemo scenes (2-4 of them) — each needs "exercise", "variant" (e.g. "good"), "posePair", "repCount" (2-3 is typical), and "titleCard": {"headline": {"en": "EXERCISE NAME"}}.

   CRITICAL: "titleCard.headline" MUST be an honest, accurate name for the movement the "posePair" actually shows. The squat-good pair shows a bodyweight squat — its headline must name a real squat variation (e.g. "BODYWEIGHT SQUAT", "JUMP SQUAT", "SQUAT HOLD"), never an unrelated exercise. The pushup-good pair shows a push-up — its headline must name a real push-up variation, never an unrelated exercise. Since only these two pose pairs exist today, this template can only ever depict squat and push-up movements. If the requested topic isn't naturally a squat/push-up superset, reframe the topic around a squat+push-up routine that still fits the spirit of the ask (e.g. a "banded lateral raise" request becomes a general upper/lower superset) rather than mislabeling a pose with an exercise it doesn't show.
Last. kineticWord (closer) — 2-3 short punchy closing words, e.g. "STAY" / "CONSISTENT".

Reference example (a real, already-shipped document in this exact shape):

${readExample(SUPERSET_EXAMPLE_PATH)}`;
}

export interface ScriptWriterPrompt {
  system: string;
  user: string;
}

export function buildScriptWriterPrompt(template: ScriptTemplate, topic: string): ScriptWriterPrompt {
  const templateInstructions = template === 'threeMistakes' ? threeMistakesInstructions() : supersetInstructions();
  return {
    system: `${SHARED_RULES}\n\n${templateInstructions}`,
    user: `Write a ContentDocument for this topic: ${topic}`,
  };
}
