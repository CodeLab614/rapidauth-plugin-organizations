import { APIError } from 'better-auth/api';
import { Prisma } from '@prisma/client';
import { beforeEach, expect, it, vi } from 'vitest';
import { organizationMessages } from '../messages';
import { createOrganizationAction } from './create-organization';

const mocks = vi.hoisted(() => ({
  createOrganization: vi.fn<(request: { headers: Headers }) => Promise<unknown>>(),
  getSession: vi.fn(),
  getRequestLocale: vi.fn(),
  prismaAdapter: vi.fn(),
  runWithAdapter: vi.fn(),
  reportError: vi.fn(),
  adapter: {},
  options: {},
  transaction: vi.fn(),
  dbTransaction: { user: { findUnique: vi.fn() } },
}));

vi.mock('next/headers', () => ({
  headers: async () => new Headers({ cookie: 'stale=old' }),
  cookies: async () => ({ toString: () => 'current=session' }),
}));
vi.mock('@better-auth/core/context', () => ({
  runWithAdapter: mocks.runWithAdapter,
}));
vi.mock('better-auth/adapters/prisma', () => ({
  prismaAdapter: mocks.prismaAdapter,
}));
vi.mock('@/lib/auth', () => ({
  auth: {
    api: { createOrganization: mocks.createOrganization },
    options: mocks.options,
  },
  getSession: mocks.getSession,
}));
vi.mock('@/lib/i18n/server', () => ({
  getRequestLocale: mocks.getRequestLocale,
}));
vi.mock('@/lib/i18n/project-locale', () => ({ PROJECT_LOCALE: 'en' }));
vi.mock('@/lib/prisma', () => ({ prisma: { $transaction: mocks.transaction } }));
vi.mock('@/lib/report-error', () => ({ reportError: mocks.reportError }));

const fields = { name: 'Estudio Arco', slug: 'estudio-arco' };

beforeEach(() => {
  vi.resetAllMocks();
  mocks.getSession.mockResolvedValue({ user: { id: 'creator' } });
  mocks.getRequestLocale.mockResolvedValue('es');
  mocks.transaction.mockImplementation(
    (write: (tx: typeof mocks.dbTransaction) => Promise<unknown>) => write(mocks.dbTransaction),
  );
  mocks.dbTransaction.user.findUnique.mockResolvedValue({ status: 'active', emailVerified: true });
  mocks.prismaAdapter.mockReturnValue(() => mocks.adapter);
  mocks.runWithAdapter.mockImplementation((_adapter, write: () => Promise<unknown>) => write());
});

it('passes the authenticated request to Better Auth inside the transactional adapter', async () => {
  mocks.createOrganization.mockResolvedValue({
    ...fields,
    members: [{ userId: 'creator', role: 'owner' }],
  });
  await expect(createOrganizationAction(fields)).resolves.toEqual({
    response: 'success',
    message: organizationMessages.es.form.success,
    data: fields,
  });
  expect(mocks.dbTransaction.user.findUnique).toHaveBeenCalledWith({
    where: { id: 'creator' },
    select: { status: true, emailVerified: true },
  });
  expect(mocks.prismaAdapter).toHaveBeenCalledWith(mocks.dbTransaction, {
    provider: 'postgresql',
  });
  expect(mocks.runWithAdapter).toHaveBeenCalledWith(mocks.adapter, expect.any(Function));
  expect(mocks.createOrganization).toHaveBeenCalledWith({
    headers: expect.any(Headers),
    body: { ...fields, keepCurrentActiveOrganization: true },
  });
  expect(mocks.createOrganization.mock.calls[0][0].headers.get('cookie')).toBe('current=session');
});

it('rejects unauthenticated callers and caller-supplied roles before calling Better Auth', async () => {
  mocks.getSession.mockResolvedValueOnce(null);
  await expect(createOrganizationAction(fields)).resolves.toMatchObject({
    response: 'error',
    message: organizationMessages.es.errors.session,
    data: null,
  });
  await expect(createOrganizationAction({ ...fields, role: 'owner' })).resolves.toMatchObject({
    response: 'error',
    message: organizationMessages.es.errors.invalid,
    data: null,
  });
  expect(mocks.createOrganization).not.toHaveBeenCalled();
});

it.each([
  [null, 'inactive'],
  [{ status: 'inactive', emailVerified: true }, 'inactive'],
  [{ status: 'active', emailVerified: false }, 'unverified'],
] as const)(
  'rejects an ineligible current account before creating an organization',
  async (user, key) => {
    mocks.dbTransaction.user.findUnique.mockResolvedValue(user);
    await expect(createOrganizationAction(fields)).resolves.toEqual({
      response: 'error',
      message: organizationMessages.es.errors[key],
      data: null,
    });
    expect(mocks.createOrganization).not.toHaveBeenCalled();
  },
);

it.each([
  APIError.from('BAD_REQUEST', {
    code: 'ORGANIZATION_ALREADY_EXISTS',
    message: 'Duplicate',
  }),
  new Prisma.PrismaClientKnownRequestError('Unique constraint', {
    code: 'P2002',
    clientVersion: '7.10.1',
  }),
])('translates a duplicate identifier to a user message', async (error) => {
  mocks.createOrganization.mockRejectedValue(error);
  await expect(createOrganizationAction(fields)).resolves.toEqual({
    response: 'error',
    message: organizationMessages.es.errors.slugTaken,
    data: null,
  });
});

it('uses the project language if the request locale cannot be resolved', async () => {
  const error = new Error('session lookup failed');
  mocks.getRequestLocale.mockRejectedValue(error);
  await expect(createOrganizationAction(fields)).resolves.toEqual({
    response: 'error',
    message: organizationMessages.en.errors.unexpected,
    data: null,
  });
  expect(mocks.reportError).toHaveBeenCalledWith(error, { area: 'organizations.create' });
});

it('reports an unexpected transactional error without exposing it to the caller', async () => {
  const error = new Error('membership write failed');
  mocks.runWithAdapter.mockRejectedValue(error);
  await expect(createOrganizationAction(fields)).resolves.toEqual({
    response: 'error',
    message: organizationMessages.es.errors.unexpected,
    data: null,
  });
  expect(mocks.reportError).toHaveBeenCalledWith(error, {
    area: 'organizations.create',
  });
});
