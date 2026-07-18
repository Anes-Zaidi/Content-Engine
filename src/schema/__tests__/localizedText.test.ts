import { describe, expect, it } from 'vitest';
import { resolveText } from '../localizedText.ts';

describe('resolveText', () => {
  it('returns the requested locale when present', () => {
    expect(resolveText({ en: 'Hello', es: 'Hola' }, 'es')).toBe('Hola');
  });

  it('falls back to en when the requested locale is missing', () => {
    expect(resolveText({ en: 'Hello' }, 'fr')).toBe('Hello');
  });

  it('returns en directly when locale is en', () => {
    expect(resolveText({ en: 'Hello', fr: 'Bonjour' }, 'en')).toBe('Hello');
  });
});
