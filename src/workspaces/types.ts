import type { z } from 'zod';
import type { workspaceRoleSchema } from './schemas';

// Minimal session identity used to scope reads to the current account.
export interface WorkspaceViewer {
  user: { id: string };
  session: { id: string };
}

// The fields the picker and current workspace panel can display.
export interface WorkspaceSummary {
  id: string;
  name: string;
  slug: string;
  role: z.infer<typeof workspaceRoleSchema>;
}

// A mutation only returns the organization ID it changed.
export interface WorkspaceChange {
  organizationId: string | null;
}

// A recent active member shown in the workspace dashboard.
export interface OrganizationOverviewMember {
  id: string;
  name: string;
  role: WorkspaceSummary['role'];
  joinedAt: string;
}

// Counts and a bounded preview for users who manage the active organization.
export interface OrganizationOverviewData {
  roles: Record<WorkspaceSummary['role'], number>;
  pending: number;
  suspended: number;
  recentMembers: OrganizationOverviewMember[];
}
