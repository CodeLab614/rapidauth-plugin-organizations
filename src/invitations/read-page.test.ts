import { beforeEach, expect, it, vi } from 'vitest';
import { readInvitationsPage } from './read-page';

const { findMany } = vi.hoisted(() => ({ findMany: vi.fn() }));
vi.mock('@/lib/prisma', () => ({ prisma: { organizationInvitation: { findMany } } }));

beforeEach(() => findMany.mockReset());

it('scopes the listing query and cursor to the authorized organization and account', async () => {
  const date = new Date(0);
  findMany.mockResolvedValue([
    { id: 'b', email: 'b@example.test', createdAt: date, expiresAt: date },
    { id: 'a', email: 'a@example.test', createdAt: date, expiresAt: date },
  ]);
  const page = await readInvitationsPage('user', 'org', { limit: 1 });
  expect(findMany).toHaveBeenCalledWith(
    expect.objectContaining({
      where: {
        organizationId: 'org',
        status: 'pending',
        organization: {
          members: {
            some: {
              userId: 'user',
              role: { in: ['owner', 'admin'] },
              suspendedAt: null,
              user: { status: 'active' },
            },
          },
        },
      },
      take: 2,
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    }),
  );
  expect(page.rows).toEqual([
    {
      id: 'b',
      email: 'b@example.test',
      createdAt: date.toISOString(),
      expiresAt: date.toISOString(),
      expired: true,
    },
  ]);
  expect(page.nextCursor).toBeTruthy();
  await expect(
    readInvitationsPage('user', 'other', { limit: 1, cursor: page.nextCursor ?? undefined }),
  ).rejects.toThrow();
  const cursor = page.nextCursor ?? undefined;
  await expect(
    readInvitationsPage('user', 'org', { limit: 1, cursor, q: 'ana' }),
  ).rejects.toThrow();
  await expect(
    readInvitationsPage('user', 'org', { limit: 1, cursor, status: 'expired' }),
  ).rejects.toThrow();
  await expect(
    readInvitationsPage('user', 'org', { limit: 1, cursor, sort: 'sent:desc' }),
  ).rejects.toThrow();
  expect(findMany).toHaveBeenCalledTimes(1);
});

it('finds only expired invitations that match the email search and applies the requested sort', async () => {
  findMany.mockResolvedValue([]);
  await readInvitationsPage('user', 'org', {
    limit: 2,
    status: 'expired',
    q: 'ana',
    sort: 'sent:desc',
  });
  expect(findMany).toHaveBeenCalledWith(
    expect.objectContaining({
      where: expect.objectContaining({
        email: { contains: 'ana', mode: 'insensitive' },
        expiresAt: { lte: expect.any(Date) },
        status: 'pending',
      }),
      take: 3,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    }),
  );
});
