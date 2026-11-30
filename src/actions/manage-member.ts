'use server';

import { isAPIError } from 'better-auth/api';
import { cookies, headers } from 'next/headers';
import { auth, getSession } from '@/lib/auth';
import { PROJECT_LOCALE } from '@/lib/i18n/project-locale';
import { getRequestLocale } from '@/lib/i18n/server';
import { reportError } from '@/lib/report-error';
import { lockMember, lockMembers } from '../members/lock-member';
import { memberCapabilities } from '../members/policy';
import { memberCommand } from '../members/schema';
import type { MemberResult } from '../members/types';
import { organizationMessages } from '../messages';
import {
  lockOrganization,
  lockWorkspaceAccount,
  lockWorkspaceRole,
} from '../workspaces/lock-workspace';
import { organizationTransaction } from '../workspaces/organization-transaction';

// Only known failure keys are exposed to the panel.
type MemberErrorCode = keyof typeof organizationMessages.en.members.errors;

/** Represents an authorization or membership state rejection within the transaction. */
class MemberError extends Error {
  constructor(readonly code: MemberErrorCode) {
    super(code);
    this.name = 'MemberError';
  }
}

/** Applies a scoped membership operation, with auditing in the same database transaction. */
export async function manageOrganizationMemberAction(input: unknown): Promise<MemberResult> {
  let locale = PROJECT_LOCALE;
  const failure = (code: MemberErrorCode): MemberResult => ({
    response: 'error',
    message: organizationMessages[locale].members.errors[code],
    data: null,
  });

  try {
    locale = await getRequestLocale();
    const session = await getSession();
    if (!session) {
      return failure('session');
    }
    const parsed = memberCommand.safeParse(input);
    if (!parsed.success) {
      return failure('invalid');
    }
    const command = parsed.data;
    const { organizationId } = command;
    const [requestHeaders, requestCookies] = await Promise.all([headers(), cookies()]);
    const authHeaders = new Headers(requestHeaders);
    const cookie = requestCookies.toString();
    if (cookie) {
      authHeaders.set('cookie', cookie);
    } else {
      authHeaders.delete('cookie');
    }

    await organizationTransaction(
      auth.options,
      async (tx) => {
        const account = await lockWorkspaceAccount(session, tx);
        if (!account) {
          throw new MemberError('inactive');
        }
        if (!(await lockOrganization(tx, organizationId))) {
          throw new MemberError('unavailable');
        }
        const actor = await lockWorkspaceRole(session.user.id, organizationId, tx);
        if (!actor) {
          throw new MemberError('forbidden');
        }
        let targets;
        if ('memberIds' in command) {
          targets = await lockMembers(tx, organizationId, command.memberIds);
          if (targets.length !== command.memberIds.length) {
            throw new MemberError('unavailable');
          }
        } else {
          const target = await lockMember(
            tx,
            organizationId,
            command.kind === 'leave' ? { userId: session.user.id } : { memberId: command.memberId },
          );
          if (!target) {
            throw new MemberError('unavailable');
          }
          targets = [target];
        }
        for (const target of targets) {
          if (command.kind === 'leave') {
            if (
              actor === 'owner' &&
              (await tx.organizationMember.count({
                where: { organizationId, role: 'owner', suspendedAt: null, id: { not: target.id } },
              })) === 0
            ) {
              throw new MemberError('lastOwner');
            }
          } else if (
            !memberCapabilities(actor, target, target.userId === session.user.id)[command.kind]
          ) {
            throw new MemberError('forbidden');
          }
        }
        if (command.kind === 'changeRole') {
          const { role } = command;
          targets = targets.filter((target) => target.role !== role);
          if (targets.length === 0) {
            throw new MemberError('unchanged');
          }
        }

        // The database records the actor, including both role changes in a transfer.
        await tx.$queryRaw`SELECT
          set_config('rapidauth.organization_actor', ${session.user.id}, true) AS actor,
          set_config('rapidauth.organization_operation', ${command.kind}, true) AS operation`;
        return { tx, targets, account };
      },
      async ({ tx, targets, account }) => {
        for (const target of targets) {
          const where = { id: target.id, organizationId };
          switch (command.kind) {
            case 'changeRole':
              await auth.api.updateMemberRole({
                headers: authHeaders,
                body: { organizationId, memberId: target.id, role: command.role },
              });
              break;
            case 'remove':
              await auth.api.removeMember({
                headers: authHeaders,
                body: { organizationId, memberIdOrEmail: target.id },
              });
              break;
            case 'suspend':
            case 'restore':
              await tx.organizationMember.update({
                where,
                data: { suspendedAt: command.kind === 'suspend' ? new Date() : null },
              });
              break;
            case 'transfer':
              await tx.organizationMember.update({ where, data: { role: 'owner' } });
              await tx.organizationMember.update({
                where: { organizationId_userId: { organizationId, userId: session.user.id } },
                data: { role: 'admin' },
              });
              break;
            case 'leave':
              await tx.organizationMember.delete({ where });
              if (account.activeOrganizationId === organizationId) {
                await auth.api.setActiveOrganization({
                  headers: authHeaders,
                  body: { organizationId: null },
                });
              }
              break;
            default:
              throw new MemberError('invalid');
          }
        }
      },
    );
    return {
      response: 'success',
      message: organizationMessages[locale].members.completed,
      data: { organizationId },
    };
  } catch (error) {
    if (error instanceof MemberError) {
      return failure(error.code);
    }
    if (isAPIError(error) && [401, 403].includes(error.statusCode)) {
      return failure('forbidden');
    }
    reportError(error, { area: 'organizations.members.manage' });
    return failure('unexpected');
  }
}
