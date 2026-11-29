import { expect, it } from 'vitest';
import createOrganizationsAuthPlugin from './auth';

it('configures Better Auth to share the Prisma models and assign the owner role', () => {
  const plugin = createOrganizationsAuthPlugin();
  expect(plugin.options.creatorRole).toBe('owner');
  expect(plugin.schema?.member?.modelName).toBe('organizationMember');
  expect(plugin.schema?.invitation?.modelName).toBe('organizationInvitation');
});
