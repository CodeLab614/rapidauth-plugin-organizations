import { NextRequest } from 'next/server';
import { beforeEach, expect, it, vi } from 'vitest';
import { GET } from './memberships';

const mocks = vi.hoisted(() => ({ session: vi.fn(), account: vi.fn(), read: vi.fn() }));
vi.mock('@/lib/auth', () => ({ getSession: mocks.session }));
vi.mock('@/lib/prisma', () => ({ prisma: {} }));
vi.mock('../workspaces/read-workspace', () => ({ readWorkspaceAccount: mocks.account }));
vi.mock('../workspaces/read-memberships-page', () => ({ readMembershipsPage: mocks.read }));

const url = 'https://example.test/api/extensions/organizations/memberships';
const session = { session: { id: 'session' }, user: { id: 'user' } };

beforeEach(() => {
  vi.resetAllMocks();
  mocks.session.mockResolvedValue(session);
  mocks.account.mockResolvedValue({ activeOrganizationId: null });
});

it('returns one private page for the session user', async () => {
  const page = { rows: [], nextCursor: null, limit: 2 };
  mocks.read.mockResolvedValue(page);
  const response = await GET(new NextRequest(`${url}?limit=2`));
  expect(response.status).toBe(200);
  expect(response.headers.get('Cache-Control')).toBe('private, no-store');
  await expect(response.json()).resolves.toEqual(page);
  expect(mocks.read).toHaveBeenCalledWith('user', expect.objectContaining({ limit: 2 }));
});

it('rejects invalid input, a missing session and an inactive account', async () => {
  expect((await GET(new NextRequest(`${url}?limit=-1`))).status).toBe(400);
  mocks.session.mockResolvedValueOnce(null);
  expect((await GET(new NextRequest(url))).status).toBe(401);
  mocks.account.mockResolvedValueOnce(null);
  expect((await GET(new NextRequest(url))).status).toBe(403);
  expect(mocks.read).not.toHaveBeenCalled();
});
