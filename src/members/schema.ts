import { z } from 'zod';

// The action accepts only URL-safe organization and membership IDs.
export const memberScopeId = z
  .string()
  .min(1)
  .max(128)
  .regex(/^[A-Za-z0-9_-]+$/);

// The role selector can assign administrator and member roles.
const changeableRole = z.enum(['member', 'admin']);

// Only the dedicated transfer command can assign ownership.
export const memberCommand = z.discriminatedUnion('kind', [
  z.strictObject({
    kind: z.literal('changeRole'),
    organizationId: memberScopeId,
    memberId: memberScopeId,
    role: changeableRole,
  }),
  z.strictObject({
    kind: z.enum(['suspend', 'restore', 'remove', 'transfer']),
    organizationId: memberScopeId,
    memberId: memberScopeId,
  }),
  z.strictObject({ kind: z.literal('leave'), organizationId: memberScopeId }),
]);
