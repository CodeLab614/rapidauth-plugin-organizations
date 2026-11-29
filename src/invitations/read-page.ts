import type { z } from 'zod';
import {
  decodeKeysetCursor,
  keysetAfterWhere,
  keysetFingerprint,
  keysetNextCursor,
} from '@/helpers/lists/cursor';
import { prisma } from '@/lib/prisma';
import type { invitationsListing, InvitationsPage } from './list-query';

// The query is validated by the same listing schema at both entry points.
type InvitationListInput = z.output<typeof invitationsListing.querySchema>;

/** Reads a bounded page of pending invitations after the caller checks organization access. */
export async function readInvitationsPage(
  userId: string,
  organizationId: string,
  input: InvitationListInput,
): Promise<InvitationsPage> {
  const { cursor, limit } = input;
  const fingerprint = keysetFingerprint([
    'organizations.invitations',
    userId,
    organizationId,
    'createdAt:desc,id:desc',
  ]);
  const position = cursor ? decodeKeysetCursor(cursor, fingerprint, ['date', 'string']) : null;
  const rows = await prisma.organizationInvitation.findMany({
    where: {
      organizationId,
      status: 'pending',
      organization: {
        members: {
          some: {
            userId,
            role: { in: ['owner', 'admin'] },
            suspendedAt: null,
            user: { status: 'active' },
          },
        },
      },
      ...keysetAfterWhere(position),
    },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: limit + 1,
    select: { id: true, createdAt: true, email: true, expiresAt: true },
  });
  const now = Date.now();
  return {
    rows: rows.slice(0, limit).map(({ id, email, expiresAt }) => ({
      id,
      email,
      expiresAt: expiresAt.toISOString(),
      expired: expiresAt.getTime() <= now,
    })),
    nextCursor: keysetNextCursor(
      rows,
      limit,
      (row) => [row.createdAt.toISOString(), row.id],
      fingerprint,
    ),
    limit,
  };
}
