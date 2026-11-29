import { beforeEach, expect, it, vi } from 'vitest';
import {
  changeWorkspaceAction,
  renameOrganizationAction,
  resetUnavailableWorkspaceAction,
} from './workspace';

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  change: vi.fn(),
  rename: vi.fn(),
  account: vi.fn(),
  membership: vi.fn(),
  reportError: vi.fn(),
  transaction: {},
}));

vi.mock('next/headers', () => ({
  headers: async () => new Headers({ cookie: 'old=ignored' }),
  cookies: async () => ({ toString: () => 'current=session' }),
}));
vi.mock('@better-auth/core/context', () => ({
  runWithAdapter: (_adapter: unknown, work: () => unknown) => work(),
}));
vi.mock('better-auth/adapters/prisma', () => ({ prismaAdapter: () => () => ({}) }));
vi.mock('@/lib/auth', () => ({
  getSession: mocks.getSession,
  auth: {
    options: {},
    api: { setActiveOrganization: mocks.change, updateOrganization: mocks.rename },
  },
}));
vi.mock('@/lib/i18n/server', () => ({ getRequestLocale: async () => 'es' }));
vi.mock('@/lib/i18n/project-locale', () => ({ PROJECT_LOCALE: 'en' }));
vi.mock('@/lib/prisma', () => ({
  prisma: { $transaction: (work: (tx: object) => unknown) => work(mocks.transaction) },
}));
vi.mock('@/lib/report-error', () => ({ reportError: mocks.reportError }));
vi.mock('../workspaces/lock-workspace', () => ({
  lockOrganization: async () => ({ name: 'Organization' }),
  lockWorkspaceAccount: mocks.account,
  lockWorkspaceRole: mocks.membership,
}));

const viewer = { session: { id: 'session-1' }, user: { id: 'user-1', role: 'admin' } };
const orgA = { id: 'org-a', name: 'Estudio A', slug: 'estudio-a', role: 'owner' };
const orgB = { id: 'org-b', name: 'Estudio B', slug: 'estudio-b', role: 'member' };

beforeEach(() => {
  vi.resetAllMocks();
  mocks.getSession.mockResolvedValue(viewer);
  mocks.account.mockResolvedValue({ activeOrganizationId: orgA.id });
  mocks.membership.mockImplementation((_user: string, id: string) =>
    Promise.resolve([orgA, orgB].find((org) => org.id === id)?.role ?? null),
  );
});

it('selects the requested membership and clears the selection for personal space', async () => {
  await expect(changeWorkspaceAction({ organizationId: orgB.id })).resolves.toMatchObject({
    response: 'success',
    data: { organizationId: orgB.id },
  });
  expect(mocks.membership).toHaveBeenCalledWith(viewer.user.id, orgB.id, mocks.transaction);
  expect(mocks.change).toHaveBeenCalledWith({
    headers: expect.any(Headers),
    body: { organizationId: orgB.id },
  });
  expect(mocks.change.mock.calls[0][0].headers.get('cookie')).toBe('current=session');

  await changeWorkspaceAction({ organizationId: null });
  expect(mocks.change).toHaveBeenLastCalledWith({
    headers: expect.any(Headers),
    body: { organizationId: null },
  });
});

it('rejects a target without membership even if the global role is admin', async () => {
  await expect(changeWorkspaceAction({ organizationId: 'foreign' })).resolves.toMatchObject({
    response: 'error',
    data: null,
  });
  await expect(
    renameOrganizationAction({ organizationId: 'foreign', name: 'Nombre' }),
  ).resolves.toMatchObject({ response: 'error', data: null });
  expect(mocks.change).not.toHaveBeenCalled();
  expect(mocks.rename).not.toHaveBeenCalled();
});

it('checks the role on the requested organization rather than the active organization', async () => {
  await expect(
    renameOrganizationAction({ organizationId: orgB.id, name: 'Bloqueado' }),
  ).resolves.toMatchObject({ response: 'error', data: null });
  expect(mocks.rename).not.toHaveBeenCalled();

  await expect(
    renameOrganizationAction({ organizationId: orgA.id, name: '  Nombre  ' }),
  ).resolves.toMatchObject({ response: 'success', data: { organizationId: orgA.id } });
  expect(mocks.rename).toHaveBeenCalledWith({
    headers: expect.any(Headers),
    body: { organizationId: orgA.id, data: { name: 'Nombre' } },
  });
});

it('allows the organization administrator to edit its name', async () => {
  mocks.membership.mockResolvedValue('admin');
  await expect(
    renameOrganizationAction({ organizationId: orgB.id, name: 'Nuevo' }),
  ).resolves.toMatchObject({ response: 'success', data: { organizationId: orgB.id } });
});

it('requires an active authenticated account and rejects out-of-scope fields', async () => {
  mocks.getSession.mockResolvedValueOnce(null);
  await expect(changeWorkspaceAction({ organizationId: orgA.id })).resolves.toMatchObject({
    response: 'error',
    message: 'Inicia sesión para gestionar tus espacios.',
  });
  mocks.account.mockResolvedValueOnce(null);
  await expect(changeWorkspaceAction({ organizationId: orgA.id })).resolves.toMatchObject({
    response: 'error',
    message: 'Tu cuenta debe estar activa para gestionar tus espacios.',
  });
  await expect(
    renameOrganizationAction({ organizationId: orgA.id, name: 'Nuevo', slug: 'nuevo' }),
  ).resolves.toMatchObject({ response: 'error', data: null });
  expect(mocks.change).not.toHaveBeenCalled();
  expect(mocks.rename).not.toHaveBeenCalled();
});

it('clears a revoked selection and leaves a valid selection intact', async () => {
  await resetUnavailableWorkspaceAction();
  expect(mocks.change).not.toHaveBeenCalled();

  mocks.account.mockResolvedValue({ activeOrganizationId: 'revoked' });
  await expect(resetUnavailableWorkspaceAction()).resolves.toMatchObject({
    response: 'success',
    data: { organizationId: null },
  });
  expect(mocks.membership).toHaveBeenLastCalledWith(viewer.user.id, 'revoked', mocks.transaction);
  expect(mocks.change).toHaveBeenCalledWith({
    headers: expect.any(Headers),
    body: { organizationId: null },
  });
});
