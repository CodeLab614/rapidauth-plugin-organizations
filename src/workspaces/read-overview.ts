import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { workspaceRoleSchema } from './schemas';
import type { OrganizationOverviewData } from './types';

// The full directory remains on the Members page.
const RECENT_MEMBER_LIMIT = 4;

/** Reads role totals and recent members for a verified manager of this organization. */
export async function readOrganizationOverview(
  organizationId: string,
  viewerId: string,
): Promise<OrganizationOverviewData> {
  const organization: Prisma.OrganizationWhereInput = {
    members: {
      some: {
        userId: viewerId,
        role: { in: ['owner', 'admin'] },
        suspendedAt: null,
        user: { status: 'active' },
      },
    },
  };
  const active: Prisma.OrganizationMemberWhereInput = {
    organizationId,
    organization,
    suspendedAt: null,
    role: { in: [...workspaceRoleSchema.options] },
    user: { status: 'active' },
  };

  const [roleCounts, pending, suspended, recentMembers] = await Promise.all([
    prisma.organizationMember.groupBy({ by: ['role'], where: active, _count: { _all: true } }),
    prisma.organizationInvitation.count({
      where: { organizationId, organization, status: 'pending', expiresAt: { gt: new Date() } },
    }),
    prisma.organizationMember.count({
      where: { organizationId, organization, suspendedAt: { not: null } },
    }),
    prisma.organizationMember.findMany({
      where: active,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: RECENT_MEMBER_LIMIT,
      select: { id: true, role: true, createdAt: true, user: { select: { name: true } } },
    }),
  ]);

  const roles = { owner: 0, admin: 0, member: 0 };
  for (const { role, _count: { _all: total } } of roleCounts) {
    roles[workspaceRoleSchema.parse(role)] = total;
  }

  return {
    roles,
    pending,
    suspended,
    recentMembers: recentMembers.map(({ id, role, createdAt, user }) => ({
      id,
      name: user.name,
      role: workspaceRoleSchema.parse(role),
      joinedAt: createdAt.toISOString(),
    })),
  };
}
