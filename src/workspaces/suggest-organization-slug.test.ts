import { expect, it } from 'vitest';
import { suggestOrganizationSlug } from './suggest-organization-slug';

it('suggests an ASCII identifier from a name with accents and punctuation', () => {
  expect(suggestOrganizationSlug('  Estúdio & Norte  ')).toBe('estudio-norte');
});

it('strips a trailing separator after truncating the identifier', () => {
  expect(suggestOrganizationSlug(`${'a'.repeat(63)} B`)).toBe('a'.repeat(63));
  expect(suggestOrganizationSlug(' ! ')).toBe('');
});
