import { z } from 'zod';

// These are the three membership roles used by the plugin.
export const workspaceRoleSchema = z.enum(['owner', 'admin', 'member']);

// The request sends a scoped organization ID, or null for personal space.
const organizationIdSchema = z.string().min(1).max(128);

// The mutation accepts only the explicit workspace selection.
export const changeWorkspaceSchema = z.strictObject({
  organizationId: organizationIdSchema.nullable(),
});

/** Validates the organization target and the only field editable in this release. */
export function renameOrganizationSchema(nameError: string) {
  return z.strictObject({
    organizationId: organizationIdSchema,
    name: z.string().trim().min(1, nameError).max(80, nameError),
  });
}

/** Returns whether the current membership can change the organization's name. */
export function canRenameOrganization(role: z.infer<typeof workspaceRoleSchema>) {
  return role === 'owner' || role === 'admin';
}
