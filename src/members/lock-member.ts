import { Prisma } from '@prisma/client';
import { workspaceRoleSchema } from '../workspaces/schemas';

// The lock returns both the membership state and whether its account can receive ownership.
interface LockedMember {
  id: string;
  userId: string;
  role: string;
  suspended: boolean;
  eligibleOwner: boolean;
}

// A command targets an explicit membership or the caller's own account for leaving.
type MemberSelector = { memberId: string } | { userId: string };

/** Locks the target membership and account in the requested organization. */
export async function lockMember(
  tx: Prisma.TransactionClient,
  organizationId: string,
  selector: MemberSelector,
) {
  const match =
    'memberId' in selector
      ? Prisma.sql`m.id = ${selector.memberId}`
      : Prisma.sql`m."userId" = ${selector.userId}`;
  const [member] = await tx.$queryRaw<LockedMember[]>`
    SELECT m.id, m."userId", m.role, m."suspendedAt" IS NOT NULL AS suspended,
           u.status = 'active' AND u."emailVerified" AS "eligibleOwner"
    FROM "organization_member" m
    INNER JOIN "user" u ON u.id = m."userId"
    WHERE m."organizationId" = ${organizationId} AND ${match}
    FOR UPDATE OF m FOR SHARE OF u
  `;
  const role = workspaceRoleSchema.safeParse(member?.role);
  return member && role.success ? { ...member, role: role.data } : null;
}
