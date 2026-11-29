import { NextRequest } from 'next/server';
import { beforeEach, expect, it, vi } from 'vitest';
import { GET } from './invitations';

const mocks = vi.hoisted(() => ({ session: vi.fn(), access: vi.fn(), list: vi.fn() }));
vi.mock('@/lib/auth', () => ({ getSession: mocks.session }));
vi.mock('@/lib/prisma', () => ({ prisma: {} }));
vi.mock('../invitations/access', () => ({ readInvitationAccess: mocks.access }));
vi.mock('../invitations/read-page', () => ({ readInvitationsPage: mocks.list }));

const url = 'https://example.test/api/extensions/organizations/invitations/org';
const context = { params: Promise.resolve({ organizationId: 'org' }) };
beforeEach(() => vi.resetAllMocks());

it('returns only a private page for the requested organization', async () => {
  mocks.session.mockResolvedValue({ user: { id: 'manager' } });
  mocks.access.mockResolvedValue({ id: 'org', role: 'admin' });
  mocks.list.mockResolvedValue({ rows: [], limit: 2, nextCursor: null });
  const result = await GET(new NextRequest(`${url}?limit=2`), context);
  expect(result.status).toBe(200);
  expect(result.headers.get('cache-control')).toBe('private, no-store');
  expect(mocks.list).toHaveBeenCalledWith('manager', 'org', expect.objectContaining({ limit: 2 }));
});

it('denies guests and signed-in viewers without the scoped permission', async () => {
  expect((await GET(new NextRequest(url), context)).status).toBe(401);
  mocks.session.mockResolvedValue({ user: { id: 'global-admin', role: 'admin' } });
  expect((await GET(new NextRequest(url), context)).status).toBe(403);
  expect(mocks.list).not.toHaveBeenCalled();
});
