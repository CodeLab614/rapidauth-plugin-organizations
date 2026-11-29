'use server';

import { auth } from '@/lib/auth';
import { resolveLocale } from '@/lib/i18n/locale';
import { prisma } from '@/lib/prisma';
import { checkRateLimit } from '@/lib/rate-limit';
import { reportError } from '@/lib/report-error';
import {
  lockOrganization,
  lockWorkspaceAccount,
  lockWorkspaceRole,
} from '../workspaces/lock-workspace';
import { canManageInvitations } from '../invitations/access';
import { lockPendingInvitation } from '../invitations/locks';
import { InvitationError, runInvitationAction } from '../invitations/run-action';
import { invitationCommand } from '../invitations/schema';
import { sendOrganizationInvitation } from '../invitations/send-invitation';
import { organizationTransaction } from '../workspaces/organization-transaction';
import { organizationMessages } from '../messages';

/** Manages organization invitations, and delivers new links only after commit. */
export async function manageOrganizationInvitationAction(input: unknown) {
  return runInvitationAction('manage', async ({ session, locale, headers }) => {
    const parsed = invitationCommand.safeParse(input);
    if (!parsed.success) {
      throw new InvitationError('invalid');
    }
    const command = parsed.data;
    const { organizationId } = command;
    if (command.kind !== 'cancel') {
      const rate = await checkRateLimit([
        { key: `organization-invitation:${session.user.id}`, window: 60, max: 10 },
      ]);
      if (rate.limited) {
        throw new InvitationError('rateLimited');
      }
    }
    const mail = await organizationTransaction(
      auth.options,
      async (tx) => {
        if (!(await lockWorkspaceAccount(session, tx))) {
          throw new InvitationError('inactive');
        }
        const organization = await lockOrganization(tx, organizationId);
        if (!organization) {
          throw new InvitationError('unavailable');
        }
        const role = await lockWorkspaceRole(session.user.id, organizationId, tx);
        if (!canManageInvitations(role)) {
          throw new InvitationError('forbidden');
        }
        if (command.kind === 'create') {
          const duplicate = await tx.organizationInvitation.findFirst({
            where: { organizationId, email: command.email, status: 'pending' },
            select: { id: true },
          });
          if (duplicate) {
            throw new InvitationError('alreadyInvited');
          }
          return {
            tx,
            organization,
            email: command.email,
            locale: command.locale,
            previousId: null,
          };
        }
        const pending = await lockPendingInvitation(tx, organizationId, command.invitationId);
        if (!pending) {
          throw new InvitationError('unavailable');
        }
        return {
          tx,
          organization,
          email: pending.email,
          locale: resolveLocale(pending.locale, locale),
          previousId: pending.id,
        };
      },
      async (prepared) => {
        if (prepared.previousId) {
          await auth.api.cancelInvitation({ headers, body: { invitationId: prepared.previousId } });
        }
        if (command.kind === 'cancel') {
          return null;
        }
        const recipient = await prepared.tx.user.findFirst({
          where: { email: { equals: prepared.email, mode: 'insensitive' } },
          select: { locale: true },
        });
        const recipientLocale = resolveLocale(recipient?.locale, prepared.locale);
        const invitation = await auth.api.createInvitation({
          headers,
          body: { organizationId, email: prepared.email, role: 'member' },
        });
        await prepared.tx.organizationInvitation.update({
          where: { id: invitation.id },
          data: { locale: recipientLocale },
        });
        return {
          id: invitation.id,
          email: prepared.email,
          organization: prepared.organization.name,
          locale: recipientLocale,
        };
      },
    );

    const copy = organizationMessages[locale].invitations;
    if (!mail) {
      return { response: 'success', data: { organizationId }, message: copy.canceled };
    }
    const pending = await prisma.organizationInvitation.findFirst({
      where: { id: mail.id, status: 'pending', expiresAt: { gt: new Date() } },
      select: { id: true },
    });
    if (!pending) {
      throw new InvitationError('unavailable');
    }
    try {
      await sendOrganizationInvitation(mail);
      return { response: 'success', data: { organizationId, delivered: true }, message: copy.sent };
    } catch {
      reportError(new Error('Organization invitation delivery failed.'), {
        area: 'organizations.invitations.delivery',
      });
      return {
        response: 'success',
        data: { organizationId, delivered: false },
        message: copy.deliveryFailed,
      };
    }
  });
}
