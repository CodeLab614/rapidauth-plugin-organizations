import { z } from 'zod';

// The action accepts only URL-safe organization and membership IDs.
export const memberScopeId = z
  .string()
  .min(1)
  .max(128)
  .regex(/^[A-Za-z0-9_-]+$/);

// The role selector can assign administrator and member roles.
export const changeableRole = z.enum(['member', 'admin']);

// The organization role form uses the same values as the command validator.
export type ChangeableMemberRole = z.infer<typeof changeableRole>;

// Only the dedicated transfer command can assign ownership.
const singleMemberCommand = z.discriminatedUnion('kind', [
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

// Bounds the number of membership operations executed in one transaction.
export const MAX_BULK_MEMBERS = 25;

// Validate unique membership IDs so applying a batch never repeats a write.
const memberIds = z
  .array(memberScopeId)
  .min(2)
  .max(MAX_BULK_MEMBERS)
  .refine((ids) => new Set(ids).size === ids.length);

// Only management operations that make sense for several memberships are supported.
export const bulkMemberCommand = z.discriminatedUnion('kind', [
  z.strictObject({
    kind: z.literal('changeRole'),
    organizationId: memberScopeId,
    memberIds,
    role: changeableRole,
  }),
  z.strictObject({
    kind: z.enum(['suspend', 'restore', 'remove']),
    organizationId: memberScopeId,
    memberIds,
  }),
]);

// Keeps the individual command shape alongside the batch command.
export const memberCommand = z.union([singleMemberCommand, bulkMemberCommand]);

// Client-side confirmation state can contain only a valid batch operation.
export type BulkMemberCommand = z.infer<typeof bulkMemberCommand>;
