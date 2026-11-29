import { readOrganizationMembership, readWorkspaceAccount } from '../workspaces/read-workspace';
import type { WorkspaceViewer } from '../workspaces/types';

/** Owners and administrators can manage invitations for their own organization. */
export function canManageInvitations(role: string | null) {
  return role === 'owner' || role === 'admin';
}

/** Checks active account and current organization membership before exposing the invitation list. */
export async function readInvitationAccess(viewer: WorkspaceViewer, organizationId: string) {
  if (!(await readWorkspaceAccount(viewer))) {
    return null;
  }
  const membership = await readOrganizationMembership(viewer.user.id, organizationId);
  return membership && canManageInvitations(membership.role) ? membership : null;
}
