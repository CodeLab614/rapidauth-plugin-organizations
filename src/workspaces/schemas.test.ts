import { expect, it } from 'vitest';
import { canRenameOrganization, changeWorkspaceSchema, renameOrganizationSchema } from './schemas';

it('permits explicit personal space and rejects implicit or extra inputs', () => {
  expect(changeWorkspaceSchema.parse({ organizationId: null })).toEqual({ organizationId: null });
  expect(changeWorkspaceSchema.safeParse({}).success).toBe(false);
  expect(changeWorkspaceSchema.safeParse({ organizationId: 'org', role: 'owner' }).success).toBe(
    false,
  );
});

it('trims the name and validates its limit', () => {
  const schema = renameOrganizationSchema('Invalid name');
  expect(schema.parse({ organizationId: 'org', name: ' New name ' }).name).toBe('New name');
  expect(schema.safeParse({ organizationId: 'org', name: 'x'.repeat(81) }).success).toBe(false);
});

it('permits renaming for owners and administrators within the organization', () => {
  expect(canRenameOrganization('owner')).toBe(true);
  expect(canRenameOrganization('admin')).toBe(true);
  expect(canRenameOrganization('member')).toBe(false);
});
