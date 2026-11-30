import { beforeEach, expect, it, vi } from 'vitest';
import { manageOrganizationMemberAction } from './manage-member';

const mocks = vi.hoisted(() => ({
  session: vi.fn(),
  account: vi.fn(),
  organization: vi.fn(),
  role: vi.fn(),
  target: vi.fn(),
  targets: vi.fn(),
  tx: {
    organizationMember: { count: vi.fn(), update: vi.fn(), delete: vi.fn() },
    $queryRaw: vi.fn(),
  },
  api: { updateMemberRole: vi.fn(), removeMember: vi.fn(), setActiveOrganization: vi.fn() },
  report: vi.fn(),
}));
vi.mock('@/lib/auth', () => ({ auth: { api: mocks.api }, getSession: mocks.session }));
vi.mock('@/lib/i18n/server', () => ({ getRequestLocale: async () => 'en' }));
vi.mock('@/lib/report-error', () => ({ reportError: mocks.report }));
vi.mock('next/headers', () => ({
  headers: async () => new Headers({ cookie: 'previous=1' }),
  cookies: async () => ({ toString: () => 'current=1' }),
}));
vi.mock('../members/lock-member', () => ({ lockMember: mocks.target, lockMembers: mocks.targets }));
vi.mock('../workspaces/lock-workspace', () => ({
  lockWorkspaceAccount: mocks.account,
  lockOrganization: mocks.organization,
  lockWorkspaceRole: mocks.role,
}));
vi.mock('../workspaces/organization-transaction', () => ({
  organizationTransaction: async (
    _options: unknown,
    prepare: (transaction: typeof mocks.tx) => Promise<unknown>,
    execute: (prepared: unknown) => Promise<unknown>,
  ) => execute(await prepare(mocks.tx)),
}));

const org = 'studio';
const member = {
  id: 'membership',
  userId: 'target',
  role: 'member',
  eligibleOwner: true,
  suspended: false,
};
const command = { organizationId: org, memberId: member.id };

beforeEach(() => {
  vi.resetAllMocks();
  mocks.session.mockResolvedValue({ user: { id: 'viewer' }, session: { id: 'session' } });
  mocks.account.mockResolvedValue({ activeOrganizationId: org });
  mocks.organization.mockResolvedValue({ name: 'Studio' });
  mocks.role.mockResolvedValue('owner');
  mocks.target.mockResolvedValue(member);
});

it('rejects invalid commands and cross-organization targets before any writes', async () => {
  await expect(
    manageOrganizationMemberAction({ ...command, kind: 'changeRole', role: 'owner' }),
  ).resolves.toMatchObject({ response: 'error' });
  expect(mocks.account).not.toHaveBeenCalled();
  mocks.target.mockResolvedValue(null);
  await expect(
    manageOrganizationMemberAction({ ...command, kind: 'remove' }),
  ).resolves.toMatchObject({ response: 'error' });
  expect(mocks.target).toHaveBeenCalledWith(mocks.tx, org, { memberId: member.id });
  expect(mocks.api.removeMember).not.toHaveBeenCalled();
});

it('allows administrators to manage basic members, with scoped auth headers', async () => {
  mocks.role.mockResolvedValue('admin');
  await expect(
    manageOrganizationMemberAction({ ...command, kind: 'suspend' }),
  ).resolves.toMatchObject({ response: 'success' });
  expect(mocks.tx.organizationMember.update).toHaveBeenCalledWith({
    where: { id: member.id, organizationId: org },
    data: { suspendedAt: expect.any(Date) },
  });
  mocks.target.mockResolvedValue({ ...member, suspended: true });
  await expect(
    manageOrganizationMemberAction({ ...command, kind: 'restore' }),
  ).resolves.toMatchObject({ response: 'success' });
  expect(mocks.tx.organizationMember.update).toHaveBeenLastCalledWith({
    where: { id: member.id, organizationId: org },
    data: { suspendedAt: null },
  });
  await expect(
    manageOrganizationMemberAction({ ...command, kind: 'remove' }),
  ).resolves.toMatchObject({ response: 'success' });
  expect(mocks.api.removeMember).toHaveBeenCalledWith({
    headers: new Headers({ cookie: 'current=1' }),
    body: { organizationId: org, memberIdOrEmail: member.id },
  });
  mocks.target.mockResolvedValue({ ...member, role: 'admin' });
  await expect(
    manageOrganizationMemberAction({ ...command, kind: 'suspend' }),
  ).resolves.toMatchObject({ response: 'error' });
  expect(mocks.tx.organizationMember.update).toHaveBeenCalledTimes(2);
});

it('changes roles only for the scoped owner and passes the known role to Better Auth', async () => {
  await expect(
    manageOrganizationMemberAction({ ...command, kind: 'changeRole', role: 'admin' }),
  ).resolves.toMatchObject({ response: 'success' });
  expect(mocks.api.updateMemberRole).toHaveBeenCalledWith({
    headers: new Headers({ cookie: 'current=1' }),
    body: { organizationId: org, memberId: member.id, role: 'admin' },
  });
  await expect(
    manageOrganizationMemberAction({ ...command, kind: 'changeRole', role: 'member' }),
  ).resolves.toMatchObject({ response: 'error' });
  expect(mocks.api.updateMemberRole).toHaveBeenCalledTimes(1);
});

it('promotes an eligible target before demoting the current owner', async () => {
  await expect(
    manageOrganizationMemberAction({ ...command, kind: 'transfer' }),
  ).resolves.toMatchObject({ response: 'success' });
  expect(mocks.tx.$queryRaw.mock.calls[0].slice(1)).toEqual(['viewer', 'transfer']);
  expect(mocks.tx.organizationMember.update.mock.calls).toEqual([
    [{ where: { organizationId: org, id: member.id }, data: { role: 'owner' } }],
    [
      {
        where: { organizationId_userId: { organizationId: org, userId: 'viewer' } },
        data: { role: 'admin' },
      },
    ],
  ]);
});

it('rejects the last owner leaving and clears the active selection for a departing member', async () => {
  const input = { organizationId: org, kind: 'leave' };
  mocks.tx.organizationMember.count.mockResolvedValue(0);
  await expect(manageOrganizationMemberAction(input)).resolves.toMatchObject({ response: 'error' });
  expect(mocks.tx.organizationMember.delete).not.toHaveBeenCalled();
  mocks.role.mockResolvedValue('member');
  await expect(manageOrganizationMemberAction(input)).resolves.toMatchObject({
    response: 'success',
  });
  expect(mocks.target).toHaveBeenLastCalledWith(mocks.tx, org, { userId: 'viewer' });
  expect(mocks.api.setActiveOrganization).toHaveBeenCalledWith({
    headers: new Headers({ cookie: 'current=1' }),
    body: { organizationId: null },
  });
});

it('reports unexpected write failures without exposing internal details', async () => {
  const error = new Error('private database data');
  mocks.tx.organizationMember.update.mockRejectedValue(error);
  const result = await manageOrganizationMemberAction({ ...command, kind: 'transfer' });
  expect(result.response).toBe('error');
  expect(result.message).not.toContain(error.message);
  expect(mocks.report).toHaveBeenCalledWith(error, { area: 'organizations.members.manage' });
});

it('validates every target before writing any change and audits the authorized batch', async () => {
  const second = { ...member, id: 'second-record', userId: 'second' };
  const input = { kind: 'suspend', organizationId: org, memberIds: [member.id, second.id] };
  mocks.role.mockResolvedValue('admin');
  mocks.targets.mockResolvedValueOnce([member, { ...second, role: 'admin' }]);
  await expect(manageOrganizationMemberAction(input)).resolves.toMatchObject({ response: 'error' });
  expect(mocks.tx.organizationMember.update).not.toHaveBeenCalled();
  expect(mocks.tx.$queryRaw).not.toHaveBeenCalled();

  mocks.targets.mockResolvedValueOnce([member]);
  await expect(manageOrganizationMemberAction(input)).resolves.toMatchObject({ response: 'error' });
  expect(mocks.tx.organizationMember.update).not.toHaveBeenCalled();

  mocks.targets.mockResolvedValueOnce([member, second]);
  await expect(manageOrganizationMemberAction(input)).resolves.toMatchObject({
    response: 'success',
  });
  expect(mocks.targets).toHaveBeenLastCalledWith(mocks.tx, org, input.memberIds);
  expect(mocks.tx.$queryRaw.mock.calls[0].slice(1)).toEqual(['viewer', 'suspend']);
  expect(mocks.tx.organizationMember.update.mock.calls.map(([write]) => write.where)).toEqual([
    { organizationId: org, id: member.id },
    { organizationId: org, id: second.id },
  ]);
});

it('uses the existing auth operation for a role change and skips targets with the desired role', async () => {
  const second = { ...member, id: 'second-record', userId: 'second', role: 'admin' };
  mocks.targets.mockResolvedValue([member, second]);
  await expect(
    manageOrganizationMemberAction({
      kind: 'changeRole',
      organizationId: org,
      memberIds: [member.id, second.id],
      role: 'admin',
    }),
  ).resolves.toMatchObject({ response: 'success' });
  expect(mocks.api.updateMemberRole).toHaveBeenCalledExactlyOnceWith({
    headers: new Headers({ cookie: 'current=1' }),
    body: { organizationId: org, memberId: member.id, role: 'admin' },
  });
});

it.each([
  { kind: 'transfer', memberIds: ['one', 'two'] },
  { kind: 'leave', memberIds: ['one', 'two'] },
  { kind: 'remove', memberIds: ['one', 'one'] },
  { kind: 'suspend', memberIds: ['one'] },
  { kind: 'restore', memberIds: Array.from({ length: 26 }, (_, i) => `member-${i}`) },
])('rejects invalid bulk commands before touching the database', async (input) => {
  await expect(
    manageOrganizationMemberAction({ ...input, organizationId: org }),
  ).resolves.toMatchObject({ response: 'error' });
  expect(mocks.account).not.toHaveBeenCalled();
});
