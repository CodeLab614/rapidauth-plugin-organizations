import { beforeEach, expect, it, vi } from 'vitest';
import { readOrganizationOverview } from './read-overview';

const queries = vi.hoisted(() => ({
  groupBy: vi.fn(),
  invitations: vi.fn(),
  suspended: vi.fn(),
  members: vi.fn(),
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    organizationMember: {
      groupBy: queries.groupBy,
      count: queries.suspended,
      findMany: queries.members,
    },
    organizationInvitation: { count: queries.invitations },
  },
}));

beforeEach(() => {
  vi.resetAllMocks();
  queries.groupBy.mockResolvedValue([]);
  queries.invitations.mockResolvedValue(0);
  queries.suspended.mockResolvedValue(0);
  queries.members.mockResolvedValue([]);
});

it('checks the organization and active management membership for each read', async () => {
  await readOrganizationOverview('org', 'viewer');
  for (const query of Object.values(queries)) {
    expect(query).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          organizationId: 'org',
          organization: {
            members: {
              some: {
                userId: 'viewer',
                role: { in: ['owner', 'admin'] },
                suspendedAt: null,
                user: { status: 'active' },
              },
            },
          },
        }),
      }),
    );
  }
  expect(queries.members).toHaveBeenCalledWith(
    expect.objectContaining({
      take: 4,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    }),
  );
});

it('maps role counts and sends only the display data of recent members', async () => {
  const date = new Date('2026-11-27T12:00:00Z');
  queries.groupBy.mockResolvedValue([{ role: 'owner', _count: { _all: 2 } }]);
  queries.invitations.mockResolvedValue(1);
  queries.suspended.mockResolvedValue(3);
  queries.members.mockResolvedValue([
    { id: 'm1', role: 'owner', createdAt: date, user: { name: 'Lucía Vega' } },
  ]);
  await expect(readOrganizationOverview('org', 'viewer')).resolves.toEqual({
    roles: { owner: 2, admin: 0, member: 0 },
    pending: 1,
    suspended: 3,
    recentMembers: [{ id: 'm1', role: 'owner', name: 'Lucía Vega', joinedAt: date.toISOString() }],
  });
});
