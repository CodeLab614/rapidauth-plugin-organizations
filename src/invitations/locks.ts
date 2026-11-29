import type { Prisma } from '@prisma/client';

// The editable organization fields needed for an invitation.
interface LockedOrganization {
  name: string;
}

// Pending attributes required to authorize or replace the invitation.
interface LockedInvitation {
  id: string;
  email: string;
  expiresAt: Date;
  locale: string | null;
  role: string | null;
}

/** Serializes issuance, cancellation and acceptance within one organization. */
export async function lockInvitationOrganization(
  tx: Prisma.TransactionClient,
  organizationId: string,
) {
  const [organization] = await tx.$queryRaw<LockedOrganization[]>`
    SELECT name FROM "organization" WHERE id = ${organizationId} FOR UPDATE
  `;
  return organization ?? null;
}

/** Reads the specific pending invitation with a write lock for its state change. */
export async function lockPendingInvitation(
  tx: Prisma.TransactionClient,
  organizationId: string,
  invitationId: string,
) {
  const [invitation] = await tx.$queryRaw<LockedInvitation[]>`
    SELECT id, email, "expiresAt", locale, role
    FROM "organization_invitation"
    WHERE id = ${invitationId}
      AND "organizationId" = ${organizationId}
      AND status = 'pending'
    FOR UPDATE
  `;
  return invitation ?? null;
}
