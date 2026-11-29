import { beforeEach, expect, it, vi } from 'vitest';
import { manageOrganizationInvitationAction } from './manage-invitation';

const mocks = vi.hoisted(() => ({
  account: vi.fn(),
  role: vi.fn(),
  lockOrg: vi.fn(),
  lockInvite: vi.fn(),
  recipient: vi.fn(),
  already: vi.fn(),
  update: vi.fn(),
  create: vi.fn(),
  cancel: vi.fn(),
  send: vi.fn(),
  report: vi.fn(),
  committed: vi.fn(),
  rate: vi.fn(),
  pendingAfterCommit: vi.fn(),
}));
vi.mock('@/lib/auth', () => ({
  auth: { api: { createInvitation: mocks.create, cancelInvitation: mocks.cancel } },
}));
vi.mock('@/lib/rate-limit', () => ({ checkRateLimit: mocks.rate }));
vi.mock('@/lib/prisma', () => ({
  prisma: { organizationInvitation: { findFirst: mocks.pendingAfterCommit } },
}));
vi.mock('@/lib/report-error', () => ({ reportError: mocks.report }));
vi.mock('../workspaces/lock-workspace', () => ({
  lockWorkspaceAccount: mocks.account,
  lockOrganization: mocks.lockOrg,
  lockWorkspaceRole: mocks.role,
}));
vi.mock('../invitations/access', () => ({
  canManageInvitations: (role: string) => ['owner', 'admin'].includes(role),
}));
vi.mock('../invitations/locks', () => ({
  lockPendingInvitation: mocks.lockInvite,
}));
vi.mock('../invitations/send-invitation', () => ({ sendOrganizationInvitation: mocks.send }));
vi.mock('../invitations/run-action', () => ({
  InvitationError: Error,
  runInvitationAction: (_operation: unknown, work: (request: object) => unknown) =>
    work({
      session: { user: { id: 'owner' }, session: { id: 'session' } },
      locale: 'en',
      headers: new Headers(),
    }),
}));
vi.mock('../workspaces/organization-transaction', () => ({
  organizationTransaction: async (
    _options: unknown,
    prepare: (tx: object) => Promise<unknown>,
    execute: (prepared: unknown) => Promise<unknown>,
  ) => {
    const tx = {
      organizationInvitation: { findFirst: mocks.already, update: mocks.update },
      user: { findFirst: mocks.recipient },
    };
    const result = await execute(await prepare(tx));
    mocks.committed();
    return result;
  },
}));

const request = {
  kind: 'create',
  organizationId: 'org',
  email: 'guest@example.test',
  locale: 'es',
};
beforeEach(() => {
  vi.resetAllMocks();
  mocks.account.mockResolvedValue({});
  mocks.rate.mockResolvedValue({ limited: false });
  mocks.pendingAfterCommit.mockResolvedValue({ id: 'new' });
  mocks.role.mockResolvedValue('owner');
  mocks.lockOrg.mockResolvedValue({ name: 'Studio' });
  mocks.create.mockResolvedValue({ id: 'new' });
});

it('honors the existing recipient language and delivers only after commit', async () => {
  mocks.recipient.mockResolvedValue({ locale: 'en' });
  await expect(manageOrganizationInvitationAction(request)).resolves.toMatchObject({
    response: 'success',
    data: { organizationId: 'org', delivered: true },
  });
  expect(mocks.create).toHaveBeenCalledWith({
    headers: expect.any(Headers),
    body: { organizationId: 'org', email: request.email, role: 'member' },
  });
  expect(mocks.update).toHaveBeenCalledWith({ where: { id: 'new' }, data: { locale: 'en' } });
  expect(mocks.send).toHaveBeenCalledWith({
    id: 'new',
    email: request.email,
    organization: 'Studio',
    locale: 'en',
  });
  expect(mocks.committed.mock.invocationCallOrder[0]).toBeLessThan(
    mocks.send.mock.invocationCallOrder[0],
  );
});

it('preserves a committed pending link when delivery fails and resends with a replacement', async () => {
  mocks.send.mockRejectedValueOnce(new Error('SMTP error'));
  await expect(manageOrganizationInvitationAction(request)).resolves.toMatchObject({
    response: 'success',
    data: { delivered: false },
  });
  expect(mocks.report).toHaveBeenCalled();
  mocks.lockInvite.mockResolvedValue({ id: 'old', email: request.email, locale: 'es' });
  await expect(
    manageOrganizationInvitationAction({
      kind: 'resend',
      organizationId: 'org',
      invitationId: 'old',
    }),
  ).resolves.toMatchObject({ response: 'success', data: { delivered: true } });
  expect(mocks.cancel).toHaveBeenCalledWith({
    headers: expect.any(Headers),
    body: { invitationId: 'old' },
  });
  expect(mocks.send).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'new', locale: 'es' }));
});

it('scopes cancellation and prevents duplicate and unauthorized invitations', async () => {
  mocks.role.mockResolvedValueOnce('member');
  await expect(manageOrganizationInvitationAction(request)).rejects.toThrow('forbidden');
  mocks.already.mockResolvedValueOnce({ id: 'same' });
  await expect(manageOrganizationInvitationAction(request)).rejects.toThrow('alreadyInvited');
  await expect(
    manageOrganizationInvitationAction({
      kind: 'cancel',
      organizationId: 'other',
      invitationId: 'known',
    }),
  ).rejects.toThrow('unavailable');
  expect(mocks.lockInvite).toHaveBeenLastCalledWith(expect.anything(), 'other', 'known');
  expect(mocks.cancel).not.toHaveBeenCalled();

  mocks.lockInvite.mockResolvedValue({ id: 'known', email: request.email, locale: 'es' });
  await expect(
    manageOrganizationInvitationAction({
      kind: 'cancel',
      organizationId: 'org',
      invitationId: 'known',
    }),
  ).resolves.toMatchObject({ response: 'success' });
  expect(mocks.create).not.toHaveBeenCalled();
  expect(mocks.send).not.toHaveBeenCalled();
});

it('limits sends and skips the provider if another operation already replaced the pending link', async () => {
  mocks.rate.mockResolvedValueOnce({ limited: true });
  await expect(manageOrganizationInvitationAction(request)).rejects.toThrow('rateLimited');
  expect(mocks.create).not.toHaveBeenCalled();
  mocks.pendingAfterCommit.mockResolvedValueOnce(null);
  await expect(manageOrganizationInvitationAction(request)).rejects.toThrow('unavailable');
  expect(mocks.committed).toHaveBeenCalled();
  expect(mocks.send).not.toHaveBeenCalled();
});
