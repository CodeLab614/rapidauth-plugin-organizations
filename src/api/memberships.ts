import type { NextRequest } from 'next/server';
import {
  listRouteError,
  listRouteJson,
  parseListQuery,
  requireListAccess,
} from '@/helpers/lists/route';
import { membershipsListing } from '../workspaces/memberships-query';
import { readMembershipsPage } from '../workspaces/read-memberships-page';
import { readWorkspaceAccount } from '../workspaces/read-workspace';

/** Returns a private cursor page of permissible organizations for the current account. */
export async function GET(request: NextRequest): Promise<Response> {
  const parsed = parseListQuery(request.nextUrl.searchParams, membershipsListing.querySchema);
  if (!parsed.success) {
    return listRouteError('INVALID_QUERY', 400);
  }

  const result = await requireListAccess({ access: 'user' }, async (session) => {
    if (!(await readWorkspaceAccount(session))) {
      return listRouteError('FORBIDDEN', 403);
    }
    return listRouteJson(await readMembershipsPage(session.user.id, parsed.data));
  });
  return result instanceof Response ? result : result.data;
}
