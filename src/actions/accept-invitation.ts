'use server';

import { auth } from '@/lib/auth';
import { organizationMessages } from '../messages';
import { lockOrganization, lockWorkspaceAccount } from '../workspaces/lock-workspace';
import { lockPendingInvitation } from '../invitations/locks';
import { InvitationError, runInvitationAction } from '../invitations/run-action';
import { invitationIdSchema, normalizeInviteEmail } from '../invitations/schema';
import { organizationTransaction } from '../workspaces/organization-transaction';

/** Consumes the invitation and creates membership for the verified recipient in one transaction. */
export async function acceptOrganizationInvitationAction(input: unknown) {
  return runInvitationAction('accept', async ({ session, locale, headers }) => {
    const parsed = invitationIdSchema.safeParse(input);
    if (!parsed.success) {
      throw new InvitationError('unavailable');
    }
    const invitationId = parsed.data;
    const organizationId = await organizationTransaction(
      auth.options,
      async (tx) => {
        if (!(await lockWorkspaceAccount(session, tx))) {
          throw new InvitationError('inactive');
        }
        const account = await tx.user.findUnique({
          where: { id: session.user.id },
          select: { email: true, emailVerified: true },
        });
        if (!account?.emailVerified) {
          throw new InvitationError('unverified');
        }
        const target = await tx.organizationInvitation.findUnique({
          where: { id: invitationId },
          select: { organizationId: true },
        });
        if (!target || !(await lockOrganization(tx, target.organizationId))) {
          throw new InvitationError('unavailable');
        }
        const invitation = await lockPendingInvitation(tx, target.organizationId, invitationId);
        if (
          !invitation ||
          invitation.role !== 'member' ||
          invitation.expiresAt.getTime() <= Date.now()
        ) {
          throw new InvitationError('unavailable');
        }
        if (normalizeInviteEmail(invitation.email) !== normalizeInviteEmail(account.email)) {
          throw new InvitationError('wrongEmail');
        }
        const membership = await tx.organizationMember.findUnique({
          where: {
            organizationId_userId: {
              organizationId: target.organizationId,
              userId: session.user.id,
            },
          },
          select: { id: true },
        });
        if (membership) {
          throw new InvitationError('alreadyMember');
        }
        return target.organizationId;
      },
      async (targetId) => {
        await auth.api.acceptInvitation({ headers, body: { invitationId } });
        return targetId;
      },
    );
    return {
      response: 'success',
      data: { organizationId },
      message: organizationMessages[locale].invitations.accepted,
    };
  });
}
