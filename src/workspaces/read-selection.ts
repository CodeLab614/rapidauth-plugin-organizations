import { cache } from 'react';
import { readOrganizationMembership, readWorkspaceAccount } from './read-workspace';

/** Shares the authenticated session and verified membership across a dashboard request. */
export const readWorkspaceSelection = cache(async (userId: string, sessionId: string) => {
  const account = await readWorkspaceAccount({ user: { id: userId }, session: { id: sessionId } });
  const active = account?.activeOrganizationId
    ? await readOrganizationMembership(userId, account.activeOrganizationId)
    : null;
  return {
    eligible: Boolean(account),
    active,
    unavailable: Boolean(account?.activeOrganizationId && !active),
  };
});
