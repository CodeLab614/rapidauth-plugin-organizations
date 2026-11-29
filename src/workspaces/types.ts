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
