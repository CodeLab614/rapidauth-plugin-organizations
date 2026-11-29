import type { z } from 'zod';
import {
  decodeKeysetCursor,
  keysetAfterWhere,
  keysetFingerprint,
  keysetNextCursor,
} from '@/helpers/lists/cursor';
import { prisma } from '@/lib/prisma';
import type { membershipsListing, MembershipsPage } from './memberships-query';
import { toWorkspaceSummary, workspaceMembershipSelect } from './read-workspace';
import { workspaceRoleSchema } from './schemas';
import type { WorkspaceSummary } from './types';

// The route and the Server Component share the validated query contract.
type MembershipsListQuery = z.output<typeof membershipsListing.querySchema>;

/** Reads one ordered cursor page filtered to the signed-in account's memberships. */
export async function readMembershipsPage(
  userId: string,
  { cursor, limit }: MembershipsListQuery,
): Promise<MembershipsPage> {
  const fingerprint = keysetFingerprint([
    'organizations.memberships',
    userId,
    'createdAt:desc,id:desc',
  ]);
  const position = cursor ? decodeKeysetCursor(cursor, fingerprint, ['date', 'string']) : null;
  const rows = await prisma.organizationMember.findMany({
    where: {
      userId,
      user: { status: 'active' },
      suspendedAt: null,
      role: { in: workspaceRoleSchema.options },
      ...keysetAfterWhere(position),
    },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: limit + 1,
    select: { id: true, createdAt: true, ...workspaceMembershipSelect },
  });

  return {
    rows: rows
      .slice(0, limit)
      .map(toWorkspaceSummary)
      .filter((row): row is WorkspaceSummary => row !== null),
    nextCursor: keysetNextCursor(
      rows,
      limit,
      (row) => [row.createdAt.toISOString(), row.id],
      fingerprint,
    ),
    limit,
  };
}
