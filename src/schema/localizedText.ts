import { z } from 'zod';

export const LocalizedTextSchema = z.object({
  en: z.string().min(1),
  es: z.string().min(1).optional(),
  fr: z.string().min(1).optional(),
});

export type LocalizedText = z.infer<typeof LocalizedTextSchema>;

export type Locale = 'en' | 'es' | 'fr';

/** Falls back to `en` when the requested locale's text is absent. */
export function resolveText(text: LocalizedText, locale: Locale): string {
  return text[locale] ?? text.en;
}
