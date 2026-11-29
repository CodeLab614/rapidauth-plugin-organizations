import type { NextRequest } from 'next/server';
import {
  listRouteError,
  listRouteJson,
  parseListQuery,
  requireListAccess,
} from '@/helpers/lists/route';
import { readInvitationAccess } from '../invitations/access';
import { invitationsListing } from '../invitations/list-query';
import { readInvitationsPage } from '../invitations/read-page';
import { invitationOrganizationId } from '../invitations/schema';

// Next supplies the organization segment to this handler.
interface InvitationRouteContext {
  params: Promise<{ organizationId: string }>;
}

/** Returns one private page to an owner or administrator of the requested organization. */
export async function GET(
  request: NextRequest,
  context: InvitationRouteContext,
): Promise<Response> {
  const target = invitationOrganizationId.safeParse((await context.params).organizationId);
  const query = parseListQuery(request.nextUrl.searchParams, invitationsListing.querySchema);
  if (!query.success || !target.success) {
    return listRouteError('INVALID_QUERY', 400);
  }
  const result = await requireListAccess({ access: 'user' }, async (session) => {
    const access = await readInvitationAccess(session, target.data);
    if (!access) {
      return listRouteError('FORBIDDEN', 403);
    }
    return listRouteJson(await readInvitationsPage(session.user.id, target.data, query.data));
  });
  return result instanceof Response ? result : result.data;
}
