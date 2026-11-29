import { expect, it } from 'vitest';
import { flattenCatalog } from '@/lib/i18n/catalog';
import { organizationMessages } from './messages';

it('provides every organization message in both languages', () => {
  const { en, es } = organizationMessages;
  expect(Object.keys(flattenCatalog(en)).sort()).toEqual(Object.keys(flattenCatalog(es)).sort());
  expect(en.navigation.title).toBe(en.page.title);
  expect(es.navigation.title).toBe(es.page.title);
});
