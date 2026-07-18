import { z } from 'zod';
import { LocalizedTextSchema } from './localizedText.ts';

/** Constant for a whole video by convention (see the reference-video analysis),
 * but kept per-scene in the schema so carousel content can still alternate
 * chalk/secondary per slide the way the original static pipeline did. */
export const BackgroundTokenSchema = z.enum(['chalk', 'secondary']);
export type BackgroundToken = z.infer<typeof BackgroundTokenSchema>;

const SceneBaseSchema = z.object({
  id: z.string().min(1),
  background: BackgroundTokenSchema,
});

/** Normalized (0-1) region within the character's bounding box, not the
 * full canvas — a "target muscle" callout tint, e.g. the chest-highlight
 * hook from the reference video. Color defaults to Rep Red in the renderer
 * when omitted. */
export const MuscleHighlightRegionSchema = z.object({
  x: z.number().min(0).max(1),
  y: z.number().min(0).max(1),
  width: z.number().min(0).max(1),
  height: z.number().min(0).max(1),
  color: z.string().min(1).optional(),
});
export type MuscleHighlightRegion = z.infer<typeof MuscleHighlightRegionSchema>;

export const ColdOpenSceneSchema = SceneBaseSchema.extend({
  sceneType: z.literal('coldOpen'),
  characterAssetId: z.string().min(1),
  /** Ignored when `voiceover` is present — voiceover audio duration wins,
   * since the whole point of a VO cold open is that it carries the hook. */
  durationSeconds: z.number().positive().optional(),
  muscleHighlight: MuscleHighlightRegionSchema.optional(),
  voiceover: LocalizedTextSchema.optional(),
});
export type ColdOpenScene = z.infer<typeof ColdOpenSceneSchema>;

export const KineticWordSceneSchema = SceneBaseSchema.extend({
  sceneType: z.literal('kineticWord'),
  words: z.array(LocalizedTextSchema).min(1),
});
export type KineticWordScene = z.infer<typeof KineticWordSceneSchema>;

/** Locked to the mobile app's ExerciseType union — see AGENTS.md. Walking is
 * explicitly out of scope everywhere in this project. */
export const ExerciseSchema = z.enum(['squat', 'pushup']);
export type Exercise = z.infer<typeof ExerciseSchema>;

export const ExerciseDemoSceneSchema = SceneBaseSchema.extend({
  sceneType: z.literal('exerciseDemo'),
  exercise: ExerciseSchema,
  variant: z.string().min(1),
  posePair: z.object({
    top: z.string().min(1),
    bottom: z.string().min(1),
  }),
  repCount: z.number().int().positive(),
  titleCard: z.object({
    headline: LocalizedTextSchema,
    subhead: LocalizedTextSchema.optional(),
  }),
});
export type ExerciseDemoScene = z.infer<typeof ExerciseDemoSceneSchema>;

/** Single static pose + headline/subhead/body paragraph — the original
 * render.py carousel slide model, unified into this schema. Building block
 * for narrative formats like "3 Mistakes" (see First Post Script.md). */
export const StaticSlideSceneSchema = SceneBaseSchema.extend({
  sceneType: z.literal('staticSlide'),
  characterAssetId: z.string().min(1),
  headline: LocalizedTextSchema,
  subhead: LocalizedTextSchema.optional(),
  body: LocalizedTextSchema.optional(),
});
export type StaticSlideScene = z.infer<typeof StaticSlideSceneSchema>;

export const SceneSchema = z.discriminatedUnion('sceneType', [
  ColdOpenSceneSchema,
  KineticWordSceneSchema,
  ExerciseDemoSceneSchema,
  StaticSlideSceneSchema,
]);
export type Scene = z.infer<typeof SceneSchema>;
