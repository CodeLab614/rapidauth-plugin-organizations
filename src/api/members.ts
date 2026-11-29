import type { NextRequest } from 'next/server';
import {
  listRouteError,
  listRouteJson,
  parseListQuery,
  requireListAccess,
} from '@/helpers/lists/route';
import { readMemberAccess } from '../members/access';
import { membersListing } from '../members/list-query';
import { readMembersPage } from '../members/read-page';
import { memberScopeId } from '../members/schema';

// The route carries the organization ID independently of the pagination query.
interface MembersRouteContext {
  params: Promise<{ organizationId: string }>;
}

/** Returns one private member slice to an active owner or administrator of that organization. */
export async function GET(request: NextRequest, context: MembersRouteContext): Promise<Response> {
  const target = memberScopeId.safeParse((await context.params).organizationId);
  const query = parseListQuery(request.nextUrl.searchParams, membersListing.querySchema);
  if (!target.success || !query.success) {
    return listRouteError('INVALID_QUERY', 400);
  }
  const guarded = await requireListAccess({ access: 'user' }, async (session) => {
    const membership = await readMemberAccess(session, target.data);
    if (!membership || membership.role === 'member') {
      return listRouteError('FORBIDDEN', 403);
    }
    return listRouteJson(await readMembersPage(session.user.id, target.data, query.data));
  });
  return guarded instanceof Response ? guarded : guarded.data;
}
