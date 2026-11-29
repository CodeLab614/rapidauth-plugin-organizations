import { expect, it } from 'vitest';
import { organizationMessages } from './messages';
import { createOrganizationSchema } from './organization-schema';

const schema = createOrganizationSchema(organizationMessages.en.validation);

it('trims the organization name and identifier', () => {
  expect(schema.parse({ name: '  Estudio Arco  ', slug: ' estudio-arco ' })).toEqual({
    name: 'Estudio Arco',
    slug: 'estudio-arco',
  });
});

it.each(['A-team', '-team', 'team-', 'my--team', 'a', 'x'.repeat(65)])(
  'rejects the invalid identifier %s',
  (slug) => {
    expect(schema.safeParse({ name: 'Team', slug }).success).toBe(false);
  },
);

it('rejects empty names, long names and caller-supplied creator fields', () => {
  expect(schema.safeParse({ name: ' ', slug: 'team' }).success).toBe(false);
  expect(schema.safeParse({ name: 'x'.repeat(81), slug: 'team' }).success).toBe(false);
  expect(schema.safeParse({ name: 'Team', slug: 'team', userId: 'other' }).success).toBe(false);
});
