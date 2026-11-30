import { NextRequest } from 'next/server';
import { beforeEach, expect, it, vi } from 'vitest';
import { GET } from './members';

const mocks = vi.hoisted(() => ({ session: vi.fn(), access: vi.fn(), list: vi.fn() }));
vi.mock('@/lib/auth', () => ({ getSession: mocks.session }));
vi.mock('@/lib/prisma', () => ({ prisma: {} }));
vi.mock('../members/access', () => ({ readMemberAccess: mocks.access }));
vi.mock('../members/read-page', () => ({ readMembersPage: mocks.list }));

const url = 'https://example.test/api/extensions/organizations/members/org';
const context = { params: Promise.resolve({ organizationId: 'org' }) };

beforeEach(() => vi.resetAllMocks());

it('returns a private page only to a manager of the requested organization', async () => {
  mocks.session.mockResolvedValue({ user: { id: 'manager' } });
  mocks.access.mockResolvedValue({ id: 'org', role: 'admin' });
  mocks.list.mockResolvedValue({ rows: [], limit: 2, nextCursor: null });
  const result = await GET(new NextRequest(`${url}?limit=2`), context);
  expect(result.status).toBe(200);
  expect(result.headers.get('cache-control')).toBe('private, no-store');
  expect(mocks.list).toHaveBeenCalledWith('manager', 'org', expect.objectContaining({ limit: 2 }));
});

it('denies guests, unrelated global admins and basic members', async () => {
  expect((await GET(new NextRequest(url), context)).status).toBe(401);
  mocks.session.mockResolvedValue({ user: { id: 'global-admin', role: 'admin' } });
  expect((await GET(new NextRequest(url), context)).status).toBe(403);
  mocks.access.mockResolvedValue({ id: 'org', role: 'member' });
  expect((await GET(new NextRequest(url), context)).status).toBe(403);
  expect(mocks.list).not.toHaveBeenCalled();
});

it('rejects invalid query values before reading member data', async () => {
  expect((await GET(new NextRequest(`${url}?limit=500`), context)).status).toBe(400);
  expect(mocks.list).not.toHaveBeenCalled();
});

it('validates and passes the selected filters and sort through the authenticated GET route', async () => {
  mocks.session.mockResolvedValue({ user: { id: 'manager' } });
  mocks.access.mockResolvedValue({ id: 'org', role: 'owner' });
  mocks.list.mockResolvedValue({ rows: [], limit: 25, nextCursor: null });
  const result = await GET(
    new NextRequest(`${url}?role=owner,admin&status=active&sort=joined:desc`),
    context,
  );
  expect(result.status).toBe(200);
  expect(mocks.list).toHaveBeenCalledWith(
    'manager',
    'org',
    expect.objectContaining({
      role: ['owner', 'admin'],
      status: ['active'],
      sort: 'joined:desc',
    }),
  );
  expect((await GET(new NextRequest(`${url}?sort=joined:desc,joined:asc`), context)).status).toBe(
    400,
  );
});
