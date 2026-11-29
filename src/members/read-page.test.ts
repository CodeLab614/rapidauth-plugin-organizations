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
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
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
      eligibleOwner: false,
    },
  ]);
  expect(page.nextCursor).toBeTruthy();
  const query = { limit: 1, cursor: page.nextCursor ?? undefined };
  await expect(readMembersPage('manager', 'other', query)).rejects.toThrow();
  await expect(readMembersPage('other', 'org', query)).rejects.toThrow();
  expect(findMany).toHaveBeenCalledTimes(1);
});
