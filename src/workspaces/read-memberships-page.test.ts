import { beforeEach, expect, it, vi } from 'vitest';
import { readMembershipsPage } from './read-memberships-page';

const { findMany } = vi.hoisted(() => ({ findMany: vi.fn() }));
vi.mock('@/lib/prisma', () => ({ prisma: { organizationMember: { findMany } } }));

const createdAt = new Date('2026-11-29T00:00:00Z');
const memberships = ['three', 'two', 'one'].map((id) => ({
  id,
  createdAt,
  role: 'member',
  organization: { id: `org-${id}`, name: id, slug: id },
}));

beforeEach(() => findMany.mockReset());

it('scopes the directory to the authenticated account and returns a stable cursor', async () => {
  findMany.mockResolvedValueOnce(memberships).mockResolvedValueOnce(memberships.slice(2));
  const page = await readMembershipsPage('user', { limit: 2 });
  expect(findMany).toHaveBeenCalledWith(
    expect.objectContaining({
      where: {
        userId: 'user',
        user: { status: 'active' },
        suspendedAt: null,
        role: { in: ['owner', 'admin', 'member'] },
      },
      take: 3,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    }),
  );
  expect(page.rows.map((row) => row.id)).toEqual(['org-three', 'org-two']);
  expect(page.nextCursor).toBeTruthy();

  const next = await readMembershipsPage('user', {
    limit: 2,
    cursor: page.nextCursor ?? undefined,
  });
  expect(next.rows.map((row) => row.id)).toEqual(['org-one']);
  expect(next.nextCursor).toBeNull();
  expect(findMany).toHaveBeenLastCalledWith(
    expect.objectContaining({
      where: expect.objectContaining({
        OR: [{ createdAt: { lt: createdAt } }, { createdAt, id: { lt: 'two' } }],
      }),
    }),
  );
  await expect(
    readMembershipsPage('other-user', { limit: 2, cursor: page.nextCursor ?? undefined }),
  ).rejects.toThrow();
  expect(findMany).toHaveBeenCalledTimes(2);
});
