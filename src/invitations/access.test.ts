import { beforeEach, expect, it, vi } from 'vitest';
import { canManageInvitations, readInvitationAccess } from './access';

const mocks = vi.hoisted(() => ({ account: vi.fn(), membership: vi.fn() }));
vi.mock('../workspaces/read-workspace', () => ({
  readWorkspaceAccount: mocks.account,
  readOrganizationMembership: mocks.membership,
}));

const viewer = { user: { id: 'user', role: 'admin' }, session: { id: 'session' } };
beforeEach(() => vi.resetAllMocks());

it('limits the manager to the role in the requested organization', async () => {
  expect(canManageInvitations('owner')).toBe(true);
  expect(canManageInvitations('admin')).toBe(true);
  expect(canManageInvitations('member')).toBe(false);
  mocks.account.mockResolvedValue({ activeOrganizationId: 'other' });
  mocks.membership
    .mockResolvedValueOnce({ id: 'org', role: 'admin' })
    .mockResolvedValueOnce({ id: 'org', role: 'member' })
    .mockResolvedValueOnce(null);
  await expect(readInvitationAccess(viewer, 'org')).resolves.toEqual({ id: 'org', role: 'admin' });
  expect(mocks.membership).toHaveBeenCalledWith('user', 'org');
  await expect(readInvitationAccess(viewer, 'org')).resolves.toBeNull();
  await expect(readInvitationAccess(viewer, 'org')).resolves.toBeNull();
});

it('stops before loading membership for an inactive account', async () => {
  mocks.account.mockResolvedValue(null);
  await expect(readInvitationAccess(viewer, 'org')).resolves.toBeNull();
  expect(mocks.membership).not.toHaveBeenCalled();
});
