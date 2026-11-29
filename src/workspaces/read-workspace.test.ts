import { beforeEach, expect, it, vi } from 'vitest';
import {
  readOrganizationMembership,
  readWorkspaceAccount,
  workspaceMembershipSelect,
} from './read-workspace';

const mocks = vi.hoisted(() => ({ findSession: vi.fn(), findMember: vi.fn() }));
vi.mock('@/lib/prisma', () => ({
  prisma: {
    session: { findFirst: mocks.findSession },
    organizationMember: { findUnique: mocks.findMember },
  },
}));

beforeEach(() => vi.resetAllMocks());

it('looks up the selected organization on the current, unexpired session of an active account', async () => {
  const viewer = { session: { id: 'session' }, user: { id: 'user' } };
  mocks.findSession.mockResolvedValue({ activeOrganizationId: 'org' });
  await expect(readWorkspaceAccount(viewer)).resolves.toEqual({ activeOrganizationId: 'org' });
  expect(mocks.findSession).toHaveBeenCalledWith({
    where: {
      id: 'session',
      userId: 'user',
      expiresAt: { gt: expect.any(Date) },
      user: { status: 'active' },
    },
    select: { activeOrganizationId: true },
  });
});

it('requires the current membership and excludes invalid roles from the workspace', async () => {
  const organization = { id: 'org', name: 'Studio', slug: 'studio' };
  mocks.findMember
    .mockResolvedValueOnce({ organization, role: 'member' })
    .mockResolvedValueOnce(null)
    .mockResolvedValueOnce({ organization, role: 'other' });
  await expect(readOrganizationMembership('user', 'org')).resolves.toEqual({
    ...organization,
    role: 'member',
  });
  expect(mocks.findMember).toHaveBeenCalledWith({
    where: {
      organizationId_userId: { userId: 'user', organizationId: 'org' },
      user: { status: 'active' },
      suspendedAt: null,
    },
    select: workspaceMembershipSelect,
  });
  await expect(readOrganizationMembership('user', 'org')).resolves.toBeNull();
  await expect(readOrganizationMembership('user', 'org')).resolves.toBeNull();
});
