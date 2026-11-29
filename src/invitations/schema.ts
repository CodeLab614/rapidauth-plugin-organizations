import { z } from 'zod';
import { SUPPORTED_LOCALES } from '@/lib/i18n/locale';

// The default Better Auth IDs are URL-safe opaque strings.
export const invitationIdSchema = z
  .string()
  .min(1)
  .max(128)
  .regex(/^[A-Za-z0-9_-]+$/);

// Organization-scoped commands accept the exact target ID.
export const invitationOrganizationId = invitationIdSchema;

// A newly invited person can receive either of the supported languages.
export const invitationLocale = z.enum(SUPPORTED_LOCALES);

/** Matches addresses the same way when issuing and accepting an invitation. */
export function normalizeInviteEmail(email: string) {
  return email.trim().toLowerCase();
}

// Normalize addresses before checking duplicates or creating links.
export const invitationEmail = z
  .string()
  .max(320)
  .transform(normalizeInviteEmail)
  .pipe(z.email().max(254));

// Each command accepts only the fields necessary to perform that operation.
export const invitationCommand = z.discriminatedUnion('kind', [
  z.strictObject({
    kind: z.literal('create'),
    organizationId: invitationOrganizationId,
    email: invitationEmail,
    locale: invitationLocale,
  }),
  z.strictObject({
    kind: z.literal('resend'),
    organizationId: invitationOrganizationId,
    invitationId: invitationIdSchema,
  }),
  z.strictObject({
    kind: z.literal('cancel'),
    organizationId: invitationOrganizationId,
    invitationId: invitationIdSchema,
  }),
]);
