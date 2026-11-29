import { beforeEach, expect, it, vi } from 'vitest';
import { canLeaveOrganization, readMemberAccess } from './access';

const mocks = vi.hoisted(() => ({ account: vi.fn(), membership: vi.fn(), count: vi.fn() }));
vi.mock('@/lib/prisma', () => ({ prisma: { organizationMember: { count: mocks.count } } }));
vi.mock('../workspaces/read-workspace', () => ({
  readWorkspaceAccount: mocks.account,
  readOrganizationMembership: mocks.membership,
}));

beforeEach(() => vi.resetAllMocks());

it('requires an active account and scopes the membership to that account and organization', async () => {
  const viewer = { user: { id: 'viewer' }, session: { id: 'session' } };
  await expect(readMemberAccess(viewer, 'org')).resolves.toBeNull();
  expect(mocks.membership).not.toHaveBeenCalled();
  const membership = { id: 'org', name: 'Studio', role: 'owner' };
  mocks.account.mockResolvedValue({});
  mocks.membership.mockResolvedValue(membership);
  await expect(readMemberAccess(viewer, 'org')).resolves.toEqual(membership);
  expect(mocks.membership).toHaveBeenCalledWith('viewer', 'org');
});

it('checks other owners for owners only', async () => {
  await expect(canLeaveOrganization('org', 'member')).resolves.toBe(true);
  expect(mocks.count).not.toHaveBeenCalled();
  mocks.count.mockResolvedValueOnce(1).mockResolvedValueOnce(2);
  await expect(canLeaveOrganization('org', 'owner')).resolves.toBe(false);
  await expect(canLeaveOrganization('org', 'owner')).resolves.toBe(true);
  expect(mocks.count).toHaveBeenCalledWith({
    where: { organizationId: 'org', role: 'owner', suspendedAt: null },
  });
});
