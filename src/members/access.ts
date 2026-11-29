import { prisma } from '@/lib/prisma';
import { readOrganizationMembership, readWorkspaceAccount } from '../workspaces/read-workspace';
import type { WorkspaceViewer } from '../workspaces/types';
import type { MemberRole } from './types';

/** Checks the active session and membership for the requested organization. */
export async function readMemberAccess(viewer: WorkspaceViewer, organizationId: string) {
  if (!(await readWorkspaceAccount(viewer))) {
    return null;
  }
  return readOrganizationMembership(viewer.user.id, organizationId);
}

/** Returns whether the selected membership can leave without orphaning the organization. */
export async function canLeaveOrganization(organizationId: string, role: MemberRole) {
  if (role !== 'owner') {
    return true;
  }
  const owners = await prisma.organizationMember.count({
    where: { organizationId, role: 'owner', suspendedAt: null },
  });
  return owners > 1;
}
