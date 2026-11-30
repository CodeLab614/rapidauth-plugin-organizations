import type { z } from 'zod';
import { decodeKeysetCursor, keysetFingerprint, keysetNextCursor } from '@/helpers/lists/cursor';
import { prisma } from '@/lib/prisma';
import { dateCursorWhere } from '../lists/date-cursor-where';
import { workspaceRoleSchema } from '../workspaces/schemas';
import { membersListing, membersQuery, type MembersPage } from './list-query';

// The same schema validates the page's first slice and API cursors.
type MemberListInput = z.output<typeof membersListing.querySchema>;

/** Loads one page for active managers of the requested organization. */
export async function readMembersPage(
  userId: string,
  organizationId: string,
  input: MemberListInput,
): Promise<MembersPage> {
  const { cursor, limit, q, role: roles, status, sort } = input;
  const direction = (sort || membersQuery.sort) === 'joined:desc' ? 'desc' : 'asc';
  const [selectedStatus] = status ?? [];
  let suspensionFilter;
  if (status?.length === 1) {
    suspensionFilter = selectedStatus === 'active' ? null : { not: null };
  }
  const fingerprint = keysetFingerprint([
    'organizations.members',
    userId,
    organizationId,
    direction,
    q ?? '',
    [...(roles ?? [])].sort(),
    [...(status ?? [])].sort(),
  ]);
  const position = cursor ? decodeKeysetCursor(cursor, fingerprint, ['date', 'string']) : null;
  const rows = await prisma.organizationMember.findMany({
    where: {
      organizationId,
      role: { in: roles ?? workspaceRoleSchema.options },
      suspendedAt: suspensionFilter,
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
      AND: q
        ? [
            {
              OR: membersListing.options.search?.fields.map((field) => ({
                user: { [field]: { contains: q, mode: 'insensitive' as const } },
              })),
            },
          ]
        : undefined,
      ...dateCursorWhere(position, direction),
    },
    orderBy: [{ createdAt: direction }, { id: direction }],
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
    rows: rows
      .slice(0, limit)
      .flatMap(({ id, userId: memberUserId, role, suspendedAt, createdAt, user }) => {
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
            joinedAt: createdAt.toISOString(),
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
