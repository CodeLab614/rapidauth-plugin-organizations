import { beforeEach, expect, it, vi } from 'vitest';
import { acceptOrganizationInvitationAction } from './accept-invitation';

const mocks = vi.hoisted(() => ({
  account: vi.fn(),
  user: vi.fn(),
  target: vi.fn(),
  organization: vi.fn(),
  invite: vi.fn(),
  membership: vi.fn(),
  accept: vi.fn(),
}));
vi.mock('@/lib/auth', () => ({ auth: { api: { acceptInvitation: mocks.accept } } }));
vi.mock('../workspaces/lock-workspace', () => ({
  lockWorkspaceAccount: mocks.account,
  lockOrganization: mocks.organization,
}));
vi.mock('../invitations/locks', () => ({
  lockPendingInvitation: mocks.invite,
}));
vi.mock('../invitations/run-action', () => ({
  InvitationError: Error,
  runInvitationAction: (_operation: unknown, work: (request: object) => unknown) =>
    work({
      session: { user: { id: 'recipient' }, session: { id: 'session' } },
      locale: 'en',
      headers: new Headers(),
    }),
}));
vi.mock('../workspaces/organization-transaction', () => ({
  organizationTransaction: async (
    _options: unknown,
    prepare: (tx: object) => Promise<unknown>,
    execute: (prepared: unknown) => Promise<unknown>,
  ) =>
    execute(
      await prepare({
        user: { findUnique: mocks.user },
        organizationInvitation: { findUnique: mocks.target },
        organizationMember: { findUnique: mocks.membership },
      }),
    ),
}));

const pending = {
  email: 'Guest@Example.Test',
  role: 'member',
  expiresAt: new Date('2100-01-01T00:00:00Z'),
};
beforeEach(() => {
  vi.resetAllMocks();
  mocks.account.mockResolvedValue({});
  mocks.user.mockResolvedValue({ email: 'guest@example.test', emailVerified: true });
  mocks.target.mockResolvedValue({ organizationId: 'org' });
  mocks.organization.mockResolvedValue({ name: 'Studio' });
  mocks.invite.mockResolvedValue(pending);
});

it('accepts the exact invitation for the matching verified account', async () => {
  await expect(acceptOrganizationInvitationAction('invite')).resolves.toMatchObject({
    response: 'success',
    data: { organizationId: 'org' },
  });
  expect(mocks.invite).toHaveBeenCalledWith(expect.anything(), 'org', 'invite');
  expect(mocks.accept).toHaveBeenCalledWith({
    headers: expect.any(Headers),
    body: { invitationId: 'invite' },
  });
});

it('rejects a wrong address, an unverified address and an inactive account', async () => {
  mocks.user.mockResolvedValueOnce({ email: 'other@example.test', emailVerified: true });
  await expect(acceptOrganizationInvitationAction('invite')).rejects.toThrow('wrongEmail');
  mocks.user.mockResolvedValueOnce({ email: pending.email, emailVerified: false });
  await expect(acceptOrganizationInvitationAction('invite')).rejects.toThrow('unverified');
  mocks.account.mockResolvedValueOnce(null);
  await expect(acceptOrganizationInvitationAction('invite')).rejects.toThrow('inactive');
  expect(mocks.accept).not.toHaveBeenCalled();
});

it('rejects canceled, expired, privileged and already joined invitations', async () => {
  mocks.invite
    .mockResolvedValueOnce(null)
    .mockResolvedValueOnce({ ...pending, expiresAt: new Date(0) })
    .mockResolvedValueOnce({ ...pending, role: 'admin' });
  await expect(acceptOrganizationInvitationAction('invite')).rejects.toThrow('unavailable');
  await expect(acceptOrganizationInvitationAction('invite')).rejects.toThrow('unavailable');
  await expect(acceptOrganizationInvitationAction('invite')).rejects.toThrow('unavailable');
  mocks.membership.mockResolvedValue({ id: 'member' });
  await expect(acceptOrganizationInvitationAction('invite')).rejects.toThrow('alreadyMember');
  expect(mocks.accept).not.toHaveBeenCalled();
});
