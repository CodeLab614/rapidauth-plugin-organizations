import type { z } from 'zod';
import { decodeKeysetCursor, keysetFingerprint, keysetNextCursor } from '@/helpers/lists/cursor';
import { prisma } from '@/lib/prisma';
import { dateCursorWhere } from '../lists/date-cursor-where';
import { invitationsListing, invitationsQuery, type InvitationsPage } from './list-query';

// The query is validated by the same listing schema at both entry points.
type InvitationListInput = z.output<typeof invitationsListing.querySchema>;

/** Reads a bounded page of pending invitations after the caller checks organization access. */
export async function readInvitationsPage(
  userId: string,
  organizationId: string,
  input: InvitationListInput,
): Promise<InvitationsPage> {
  const { cursor, limit, q, status, sort } = input;
  const direction = (sort || invitationsQuery.sort) === 'sent:desc' ? 'desc' : 'asc';
  const [emailField] = invitationsListing.options.search?.fields ?? [];
  const now = new Date();
  let expiryFilter;
  if (status) {
    expiryFilter = status === 'expired' ? { lte: now } : { gt: now };
  }
  const fingerprint = keysetFingerprint([
    'organizations.invitations',
    userId,
    organizationId,
    direction,
    q ?? '',
    status ?? '',
  ]);
  const position = cursor ? decodeKeysetCursor(cursor, fingerprint, ['date', 'string']) : null;
  const rows = await prisma.organizationInvitation.findMany({
    where: {
      organizationId,
      status: 'pending',
      [emailField]: q ? { contains: q, mode: 'insensitive' } : undefined,
      expiresAt: expiryFilter,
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
      ...dateCursorWhere(position, direction),
    },
    orderBy: [{ createdAt: direction }, { id: direction }],
    take: limit + 1,
    select: { id: true, createdAt: true, email: true, expiresAt: true },
  });
  return {
    rows: rows.slice(0, limit).map(({ id, email, createdAt, expiresAt }) => ({
      id,
      email,
      createdAt: createdAt.toISOString(),
      expiresAt: expiresAt.toISOString(),
      expired: expiresAt <= now,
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
