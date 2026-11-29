import type { z } from 'zod';
import {
  decodeKeysetCursor,
  keysetAfterWhere,
  keysetFingerprint,
  keysetNextCursor,
} from '@/helpers/lists/cursor';
import { prisma } from '@/lib/prisma';
import { workspaceRoleSchema } from '../workspaces/schemas';
import type { membersListing, MembersPage } from './list-query';

// The same schema validates the page's first slice and API cursors.
type MemberListInput = z.output<typeof membersListing.querySchema>;

/** Loads one page for active managers of the requested organization. */
export async function readMembersPage(
  userId: string,
  organizationId: string,
  input: MemberListInput,
): Promise<MembersPage> {
  const { cursor, limit } = input;
  const fingerprint = keysetFingerprint([
    'organizations.members',
    userId,
    organizationId,
    'createdAt:desc,id:desc',
  ]);
  const position = cursor ? decodeKeysetCursor(cursor, fingerprint, ['date', 'string']) : null;
  const rows = await prisma.organizationMember.findMany({
    where: {
      organizationId,
      role: { in: workspaceRoleSchema.options },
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
    select: {
      id: true,
      userId: true,
      role: true,
      suspendedAt: true,
      createdAt: true,
      user: { select: { name: true, email: true, status: true, emailVerified: true } },
    },
  });
  return {
    rows: rows.slice(0, limit).flatMap(({ id, userId: memberUserId, role, suspendedAt, user }) => {
      const parsed = workspaceRoleSchema.safeParse(role);
      if (!parsed.success) {
        return [];
      }
      return [
        {
          id,
          userId: memberUserId,
          name: user.name,
          email: user.email,
          role: parsed.data,
          suspended: suspendedAt !== null,
          eligibleOwner: user.status === 'active' && user.emailVerified,
        },
      ];
    }),
    nextCursor: keysetNextCursor(
      rows,
      limit,
      (row) => [row.createdAt.toISOString(), row.id],
      fingerprint,
    ),
    limit,
  };
}
