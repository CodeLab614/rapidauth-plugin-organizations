import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { workspaceRoleSchema } from './schemas';
import type { WorkspaceSummary, WorkspaceViewer } from './types';

// The membership read only returns the current organization metadata and role.
export const workspaceMembershipSelect = {
  role: true,
  organization: { select: { id: true, name: true, slug: true } },
} satisfies Prisma.OrganizationMemberSelect;

// A row selected through either the active membership or the membership listing.
type WorkspaceMembership = Prisma.OrganizationMemberGetPayload<{
  select: typeof workspaceMembershipSelect;
}>;

/** Resolves the selection for an active account and the authenticated session. */
export function readWorkspaceAccount(viewer: WorkspaceViewer) {
  return prisma.session.findFirst({
    where: {
      id: viewer.session.id,
      userId: viewer.user.id,
      expiresAt: { gt: new Date() },
      user: { status: 'active' },
    },
    select: { activeOrganizationId: true },
  });
}

/** Projects the allowed role and organization data from a scoped query. */
export function toWorkspaceSummary(membership: WorkspaceMembership): WorkspaceSummary | null {
  const role = workspaceRoleSchema.safeParse(membership.role);
  return role.success ? { ...membership.organization, role: role.data } : null;
}

/** Reads role and organization metadata only when the account still has that membership. */
export async function readOrganizationMembership(
  userId: string,
  organizationId: string,
): Promise<WorkspaceSummary | null> {
  const membership = await prisma.organizationMember.findUnique({
    where: {
      organizationId_userId: { organizationId, userId },
      user: { status: 'active' },
      suspendedAt: null,
    },
    select: workspaceMembershipSelect,
  });
  return membership ? toWorkspaceSummary(membership) : null;
}
