import { z } from 'zod';
import { SceneSchema } from './scene.ts';

export const ContentDocumentSchema = z.object({
  id: z.string().min(1),
  scenes: z.array(SceneSchema).min(1),
  watermark: z.object({ text: z.string().min(1) }).optional(),
  /** Deferred: schema slot only, no selection logic yet. */
  audioCue: z.object({ trackId: z.string().min(1) }).optional(),
});

export type ContentDocument = z.infer<typeof ContentDocumentSchema>;
