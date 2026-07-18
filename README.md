# ScrollGains Content Engine

Generates both TikTok video (MP4, via [Remotion](https://www.remotion.dev)) and carousel stills (PNG) from one structured content JSON — and, as of today, can write that JSON itself from a topic, and voice its cold opens.

Supersedes the old static-only pipeline at `Content/Posts/render.py`, which is left untouched (not migrated) elsewhere in this repo tree.

## Quick start

```bash
npm install
cp .env.example .env            # fill in whichever keys you have — see AI Script Writer / Voiceover below
npm run generate:placeholders   # writes placeholder pose SVGs to public/characters/
npm run studio                  # opens Remotion Studio to preview compositions live
npm test                        # runs the full deterministic-logic test suite

# hand-authored sample -> video + carousel stills, no API keys needed
npm run render -- src/content/samples/three-mistakes-sample.json

# topic -> AI-written script -> render (see "AI Script Writer" below for env setup)
npm run write -- "3 pushup mistakes" --template=threeMistakes
npm run render -- src/content/generated/<the-file-it-wrote>.json
```

`.env` is loaded automatically by `npm run render`/`npm run write` (Node's `--env-file-if-exists`) and is gitignored — never commit it.

`npm run render` writes to `out/<content-id>/`:
- `<content-id>.mp4` — the full video
- one `.png` per scene, at that scene's "rest frame" (a clean, non-transitioning frame) — the carousel/thumbnail output

Pass `--locale=es` or `--locale=fr` to render a different language from the same content file (one locale per run — see "Not in this phase" below).

## How it works

```
topic (string)
  │
  ▼
AI Script Writer (src/scriptwriter/) — OPTIONAL, only if you're not
  │  hand-authoring the JSON. The ONLY place an LLM touches this pipeline.
  ▼
content JSON (ContentDocument)
  │  validated once, at the render CLI boundary — src/schema/content.ts
  ▼
Voiceover resolution (src/voiceover/) — OPTIONAL, only for coldOpen scenes
  │  with a `voiceover` field. Writes audio into public/audio/, returns
  │  each clip's duration.
  ▼
Timeline Compiler (deterministic, pure, unit-tested)
  │  src/timeline/compiler.ts — content JSON (+ voiceover durations) ->
  │  frame-accurate CompiledTimeline. NO LLM CALL HAPPENS HERE OR ANYWHERE
  │  BELOW THIS LINE — pose selection, word timing, rep-cycle math, reading
  │  pace are all plain, testable TypeScript.
  ▼
Remotion (ContentVideo composition, src/remotion/compositions/ContentVideo.tsx)
  │  dispatches each compiled scene to its component by sceneType
  ▼
   ├── @remotion/renderer renderMedia()  -> MP4
   └── @remotion/renderer renderStill()  -> PNG per scene, at scene.restFrame
```

### Scene types

Four scene types now — three from the reference-video analysis, plus the original carousel slide model unified into the same schema:

- **`coldOpen`** — a static hero pose, held for a few seconds. Optionally: a `muscleHighlight` (normalized region + color, rendered as a tinted overlay — the "target muscle" callout from the reference video, e.g. a red chest highlight) and/or a `voiceover` (spoken hook line; when present its audio duration drives the scene's length, not a fixed default — see Voiceover below).
- **`kineticWord`** — word-by-word kinetic typography (hooks/closers): one word full-screen at a time, centered.
- **`exerciseDemo`** — a pinned title card over a character looping between two keyframe poses (`posePair.top` / `posePair.bottom`), with a blurred/desaturated "ghost trail" of the outgoing pose during each ~0.2–0.3s crossfade. The core "premium motion" mechanic — see `src/remotion/scenes/repCyclePhase.ts` (pure, fully unit-tested) and `ExerciseDemoScene.tsx` (three layered `<PoseImage>`s: ghost, outgoing, incoming).
- **`staticSlide`** — single static pose + headline/subhead/body paragraph. The original `render.py` carousel slide model, unified into this schema. Building block for narrative formats like "3 Mistakes."

Durations are **derived, not authored**: `kineticWord` from word count, `exerciseDemo` from `repCount × cycleLength`, `staticSlide` from body-copy reading pace (with a floor), `coldOpen` from voiceover audio length when present, otherwise a fixed default. Content authors (human or LLM) supply words, rep counts, and body text — never raw frame counts or seconds.

### Two content templates

- **`three-mistakes-sample.json`** — the carousel-narrative format (cover → 3 mistakes → fix → close), all `staticSlide` scenes, background alternating chalk/secondary per scene for carousel rhythm. Matches `First Post Script.md` / `Post Scripts — Batch 1.md`.
- **`superset-sample.json`** — the "Yellow Dude" reference-video format (voiced cold open with chest highlight → kinetic-word hook → N `exerciseDemo` scenes → kinetic-word closer), one constant background for the whole video.

Both render through the same `ContentVideo` composition and the same CLI — the template is just which scene types the content JSON uses, not a code fork.

## AI Script Writer

`src/scriptwriter/` — an LLM call that takes a topic and the format rules for a chosen template, and returns a validated `ContentDocument`. If the response fails JSON parsing or schema validation, it feeds the error back to the model and retries (up to 3 attempts total) before giving up with a clear error. This is deliberately the **only** place an LLM touches the pipeline — everything from `compileTimeline` onward is plain deterministic code, for reproducibility, cost, and consistency at volume.

Two providers, picked automatically — **OpenRouter preferred when both are set**:

```bash
# .env (see .env.example)
OPENROUTER_API_KEY=...
OPENROUTER_MODEL=openai/gpt-oss-120b   # default if unset
# or, if you'd rather call Anthropic directly:
ANTHROPIC_API_KEY=sk-ant-...
```

```bash
npm run write -- "3 pushup mistakes" --template=threeMistakes
npm run write -- "banded lateral raises superset" --template=superset --locale=en
```

Writes to `src/content/generated/<doc-id>.json`, ready to feed straight into `npm run render`. The prompt (`src/scriptwriter/prompt.ts`) embeds the real asset id list (so it can't invent poses that don't exist) and a full real example document per template as a few-shot reference — read that file before changing the brand-voice rules.

**Live-tested end-to-end** via OpenRouter/GPT-OSS-120B: `npm run write -- "3 deadlift mistakes killing your back" --template=threeMistakes` produced a valid, on-brand, on-format `ContentDocument` on the first attempt (no retry needed), correctly substituting the closest real pose asset when an exact "deadlift" pose doesn't exist — then rendered clean through `npm run render` with no changes. `src/scriptwriter/__tests__/` also covers the retry/validation orchestration and the OpenRouter request/response adapter with mocked clients, independent of any live network call.

## Voiceover

`src/voiceover/` — generates TTS audio for `coldOpen` scenes that have a `voiceover` field, via a pluggable provider (`ttsProvider.ts` interface; `elevenLabsProvider.ts` is the one implementation today). No forced alignment, no word-level timestamps needed: since a cold open has no on-screen text, all that's required is the clip's total duration, parsed via `music-metadata` (pure JS, no ffmpeg dependency) — the Timeline Compiler then sizes the scene to match.

```bash
# .env
ELEVENLABS_API_KEY=...
ELEVENLABS_VOICE_ID=...   # must be a "premade"/"professional" voice — see note below
npm run render -- src/content/samples/superset-sample.json
```

A no-op (no network calls, no key required) for any content that doesn't use a `coldOpen` voiceover — `three-mistakes-sample.json` renders with zero API keys set. `superset-sample.json` *does* include a `voiceover` line on its cold open (matching the reference video's chest-highlight-plus-VO hook), so rendering it requires the two env vars above; without them, the render CLI fails fast with a clear message before touching the renderer at all, not a confusing crash mid-render.

**Live-tested end-to-end**: real ElevenLabs audio generated, written to `public/audio/`, duration parsed correctly (89 frames / 2.97s, not the fixed 90-frame default), and confirmed present as an actual audio track in the final `superset-sample.mp4` (not just muxed silently — verified via `video.mozHasAudio`/`webkitAudioDecodedByteCount` in-browser).

**Voice ID note**: ElevenLabs' free API tier rejects "voice library" (community-shared) voices with a 402 `paid_plan_required` error — use a `"premade"` or `"professional"` voice instead (`GET /v1/voices` lists what your account can actually use). `TX3LPaxmHKxFdv7VOQHJ` ("Liam — Energetic, Social Media Creator") is what's configured today and reads well for this content's tone.

## Adding a new scene / post

1. Write a new `ContentDocument` JSON by hand, or generate one with `npm run write`.
2. Every scene needs a `background` (`"chalk"` or `"secondary"`) — kept **per-scene**. Alternate it for carousel-style (`staticSlide`) content; keep it constant for continuous video (matches both current samples).
3. `exerciseDemo` scenes are locked to `exercise: 'squat' | 'pushup'`, matching the mobile app's `ExerciseType` union — walking is out of scope everywhere in this project. They can only use the pose pairs that actually exist: `squat-good-top`/`squat-good-bottom`, `pushup-good-top`/`pushup-good-bottom`.
4. Run `npm run render -- path/to/your-content.json`.

## Swapping in real character art

`src/assets/manifest.ts` maps stable asset ids (e.g. `"squat-good-top"`) to files in `public/characters/`. The 8 files currently there (4 good-form pose pairs, 3 squat mistake poses, 1 thumbs-up) are **programmatic placeholders** (`scripts/generate-placeholders.ts`), not final art. To swap in the real gold/amber duotone illustrations once they're produced (see the vault's Content System doc for the prompt spec):

1. Drop identically-named files into `public/characters/` (same asset id, can change the extension — update `manifest.ts`'s `staticFile()` call if so).
2. No component, schema, or compiler code changes needed.

## Not in this phase

Deliberately out of scope — see the approved plan for the original reasoning; items already built today are struck through:

- Distributed/parallel rendering, Remotion Lambda, a render queue
- S3/object storage (local filesystem only)
- An asset-manifest microservice (the static in-repo TS file is enough for now)
- ~~Voiceover / TTS~~ — built today, coldOpen-only, no forced alignment needed (see Voiceover above)
- Licensed music/SFX selection logic (`ContentDocument.audioCue` is a schema stub only)
- Google Sheet content-queue ingestion
- ~~LLM script-writer integration~~ — built today (see AI Script Writer above)
- Real character art (still placeholders — see above)
- Multi-locale batch automation (render one locale per CLI invocation; the schema already carries `{en, es?, fr?}` per text field, so this is a future automation layer, not a future schema change)
- CI (tests run locally via `npm test`, matching the rest of this project)
- Exercise types beyond squat/pushup
- Voiceover on scene types other than `coldOpen`
- Audio caching (re-running `npm run write`/render regenerates voiceover audio from scratch every time — fine for today's volume, worth revisiting once cost/volume grows)
- Touching `Content/Posts/render.py`

## Known issue

`renderMedia` has occasionally logged a `ProtocolError (Page.bringToFront): Target closed` warning mid-render (seen once, not since). It was non-fatal in testing — the resulting MP4 was valid and complete — but if a render ever produces a truncated or corrupt file, this is the first thing to investigate (likely a Chrome Headless Shell page-lifecycle timing issue, not a logic bug in this codebase).
