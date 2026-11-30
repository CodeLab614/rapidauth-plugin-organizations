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

/** Reads and locks matching memberships and accounts inside the organization transaction. */
async function lockMatchingMembers(
  tx: Prisma.TransactionClient,
  organizationId: string,
  match: Prisma.Sql,
) {
  const members = await tx.$queryRaw<LockedMember[]>`
    SELECT m.id, m."userId", m.role, m."suspendedAt" IS NOT NULL AS suspended,
           u.status = 'active' AND u."emailVerified" AS "eligibleOwner"
    FROM "organization_member" m
    INNER JOIN "user" u ON u.id = m."userId"
    WHERE m."organizationId" = ${organizationId} AND ${match}
    ORDER BY m.id
    FOR UPDATE OF m FOR SHARE OF u
  `;
  return members.flatMap((member) => {
    const role = workspaceRoleSchema.safeParse(member.role);
    return role.success ? [{ ...member, role: role.data }] : [];
  });
}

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
  const [member] = await lockMatchingMembers(tx, organizationId, match);
  return member ?? null;
}

/** Locks the selected memberships and accounts in one organization-scoped read. */
export function lockMembers(
  tx: Prisma.TransactionClient,
  organizationId: string,
  ids: readonly string[],
) {
  return lockMatchingMembers(tx, organizationId, Prisma.sql`m.id IN (${Prisma.join(ids)})`);
}
