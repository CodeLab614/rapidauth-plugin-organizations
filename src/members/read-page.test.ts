import { beforeEach, expect, it, vi } from 'vitest';
import { readMembersPage } from './read-page';

const { findMany } = vi.hoisted(() => ({ findMany: vi.fn() }));
vi.mock('@/lib/prisma', () => ({ prisma: { organizationMember: { findMany } } }));

beforeEach(() => findMany.mockReset());

it('scopes each page and cursor to the live manager and maps the allowed fields', async () => {
  const createdAt = new Date(0);
  const user = {
    name: 'Member',
    email: 'member@example.test',
    status: 'active',
    emailVerified: false,
  };
  findMany.mockResolvedValue([
    { id: 'b', userId: 'u', role: 'member', suspendedAt: createdAt, createdAt, user },
    { id: 'a', userId: 'v', role: 'admin', suspendedAt: null, createdAt, user },
  ]);
  const page = await readMembersPage('manager', 'org', { limit: 1 });
  expect(findMany).toHaveBeenCalledWith(
    expect.objectContaining({
      where: {
        organizationId: 'org',
        role: { in: ['owner', 'admin', 'member'] },
        organization: {
          members: {
            some: {
              userId: 'manager',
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
      userId: 'u',
      name: 'Member',
      email: 'member@example.test',
      role: 'member',
      suspended: true,
      joinedAt: createdAt.toISOString(),
      eligibleOwner: false,
    },
  ]);
  expect(page.nextCursor).toBeTruthy();
  const query = { limit: 1, cursor: page.nextCursor ?? undefined };
  await expect(readMembersPage('manager', 'other', query)).rejects.toThrow();
  await expect(readMembersPage('other', 'org', query)).rejects.toThrow();
  await expect(readMembersPage('manager', 'org', { ...query, q: 'Ada' })).rejects.toThrow();
  await expect(
    readMembersPage('manager', 'org', { ...query, status: ['active'] }),
  ).rejects.toThrow();
  await expect(readMembersPage('manager', 'org', { ...query, role: ['owner'] })).rejects.toThrow();
  await expect(
    readMembersPage('manager', 'org', { ...query, sort: 'joined:desc' }),
  ).rejects.toThrow();
  expect(findMany).toHaveBeenCalledTimes(1);
});

it('searches name and email in the bounded query for the authorized organization', async () => {
  findMany.mockResolvedValue([]);
  await readMembersPage('manager', 'org', { limit: 2, q: 'Ada' });
  expect(findMany).toHaveBeenCalledWith(
    expect.objectContaining({
      take: 3,
      where: expect.objectContaining({
        organizationId: 'org',
        AND: [
          {
            OR: [
              { user: { name: { contains: 'Ada', mode: 'insensitive' } } },
              { user: { email: { contains: 'Ada', mode: 'insensitive' } } },
            ],
          },
        ],
      }),
    }),
  );
});

it.each(['asc', 'desc'] as const)(
  'pages in %s direction for the selected roles and status',
  async (direction) => {
    const createdAt = new Date('2026-11-20T00:00:00.000Z');
    const admin = {
      id: 'member-a',
      userId: 'user-a',
      role: 'admin',
      suspendedAt: null,
      createdAt,
      user: { name: 'Ada', email: 'ada@example.test', status: 'active', emailVerified: true },
    };
    findMany.mockResolvedValueOnce([admin, { ...admin, id: 'member-b' }]).mockResolvedValueOnce([]);
    const query = {
      limit: 1,
      q: 'Ada',
      role: ['owner', 'admin'] as ('owner' | 'admin')[],
      status: ['active'] as 'active'[],
      sort: `joined:${direction}`,
    };
    const first = await readMembersPage('manager', 'org', query);
    await readMembersPage('manager', 'org', { ...query, cursor: first.nextCursor ?? undefined });
    const comparison = direction === 'asc' ? 'gt' : 'lt';
    expect(findMany.mock.lastCall?.[0]).toMatchObject({
      take: 2,
      orderBy: [{ createdAt: direction }, { id: direction }],
      where: {
        role: { in: ['owner', 'admin'] },
        suspendedAt: null,
        OR: [
          { createdAt: { [comparison]: createdAt } },
          { createdAt, id: { [comparison]: admin.id } },
        ],
        AND: [{ OR: expect.any(Array) }],
      },
    });
  },
);

it('only reads suspended rows when that status is selected', async () => {
  findMany.mockResolvedValue([]);
  await readMembersPage('manager', 'org', { limit: 1, status: ['suspended'] });
  expect(findMany.mock.lastCall?.[0].where.suspendedAt).toEqual({ not: null });
});
