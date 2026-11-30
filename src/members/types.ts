import type { WorkspaceSummary } from '../workspaces/types';

// The role persisted in a membership belongs to one organization only.
export type MemberRole = WorkspaceSummary['role'];

// The member directory returns only data used by the organization panel.
export interface ManagedMemberRow {
  id: string;
  userId: string;
  name: string;
  email: string;
  role: MemberRole;
  suspended: boolean;
  joinedAt: string;
  eligibleOwner: boolean;
}

// The client invalidates only caches for the organization changed by the action.
export type MemberResult =
  | { response: 'success'; message: string; data: { organizationId: string } }
  | { response: 'error'; message: string; data: null };
