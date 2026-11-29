import type { Prisma } from '@prisma/client';
import { workspaceRoleSchema } from './schemas';
import type { WorkspaceViewer } from './types';

// The current selection returned by the locked session.
interface WorkspaceSelection {
  activeOrganizationId: string | null;
}

/** Locks the authenticated session and account so selection and eligibility cannot change mid-write. */
export async function lockWorkspaceAccount(viewer: WorkspaceViewer, tx: Prisma.TransactionClient) {
  const [session] = await tx.$queryRaw<WorkspaceSelection[]>`
    SELECT s."activeOrganizationId"
    FROM "session" s
    INNER JOIN "user" u ON u.id = s."userId"
    WHERE s.id = ${viewer.session.id}
      AND u.id = ${viewer.user.id}
      AND s."expiresAt" > (CURRENT_TIMESTAMP AT TIME ZONE 'UTC')
      AND u.status = 'active'
    FOR UPDATE OF s
    FOR SHARE OF u
  `;
  return session ?? null;
}

/** Holds the requested membership until the workspace mutation commits. */
export async function lockWorkspaceRole(
  userId: string,
  organizationId: string,
  tx: Prisma.TransactionClient,
) {
  const [membership] = await tx.$queryRaw<{ role: string }[]>`
    SELECT role
    FROM "organization_member"
    WHERE "userId" = ${userId} AND "organizationId" = ${organizationId}
      AND "suspendedAt" IS NULL
    FOR SHARE
  `;
  const role = workspaceRoleSchema.safeParse(membership?.role);
  return role.success ? role.data : null;
}

// The locked organization fields used by workspace and member operations.
interface LockedOrganization {
  name: string;
}

/** Orders workspace, invitation and membership writes through the same organization lock. */
export async function lockOrganization(tx: Prisma.TransactionClient, organizationId: string) {
  const [organization] = await tx.$queryRaw<LockedOrganization[]>`
    SELECT name FROM "organization" WHERE id = ${organizationId} FOR NO KEY UPDATE
  `;
  return organization ?? null;
}
