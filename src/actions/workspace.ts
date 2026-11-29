'use server';

import { cookies, headers } from 'next/headers';
import { runWithAdapter } from '@better-auth/core/context';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { isAPIError } from 'better-auth/api';
import { auth, getSession } from '@/lib/auth';
import { PROJECT_LOCALE } from '@/lib/i18n/project-locale';
import { getRequestLocale } from '@/lib/i18n/server';
import { prisma } from '@/lib/prisma';
import { reportError } from '@/lib/report-error';
import { organizationMessages } from '../messages';
import {
  lockOrganization,
  lockWorkspaceAccount,
  lockWorkspaceRole,
} from '../workspaces/lock-workspace';
import {
  canRenameOrganization,
  changeWorkspaceSchema,
  renameOrganizationSchema,
} from '../workspaces/schemas';
import type { WorkspaceChange } from '../workspaces/types';

// One shape for selection and rename feedback.
type WorkspaceResult =
  | { response: 'success'; message: string; data: WorkspaceChange }
  | { response: 'error'; message: string; data: null };

/** Parses the selected operation without accepting extra request fields. */
function parseWorkspaceRequest(
  input: unknown,
  operation: 'select' | 'rename' | 'reset',
  nameError: string,
) {
  if (operation === 'rename') {
    const parsed = renameOrganizationSchema(nameError).safeParse(input);
    return parsed.success ? { kind: 'rename' as const, data: parsed.data } : null;
  }
  const parsed = changeWorkspaceSchema.safeParse(input);
  return parsed.success ? { kind: 'select' as const, data: parsed.data } : null;
}

/** Updates one explicitly requested workspace using the authenticated session. */
async function mutateWorkspace(
  input: unknown,
  operation: 'select' | 'rename' | 'reset',
): Promise<WorkspaceResult> {
  let messages = organizationMessages[PROJECT_LOCALE];
  const failure = (message: string): WorkspaceResult => ({
    response: 'error',
    message,
    data: null,
  });

  try {
    messages = organizationMessages[await getRequestLocale()];
    const session = await getSession();
    if (!session) {
      return failure(messages.workspace.errors.session);
    }
    const request = parseWorkspaceRequest(input, operation, messages.validation.name);
    if (!request) {
      return failure(messages.workspace.errors.invalid);
    }

    const [requestHeaders, requestCookies] = await Promise.all([headers(), cookies()]);
    const authHeaders = new Headers(requestHeaders);
    const cookieHeader = requestCookies.toString();
    if (cookieHeader) {
      authHeaders.set('cookie', cookieHeader);
    } else {
      authHeaders.delete('cookie');
    }

    return await prisma.$transaction(async (transaction) => {
      const account = await lockWorkspaceAccount(session, transaction);
      if (!account) {
        return failure(messages.workspace.errors.inactive);
      }

      const { organizationId } = request.data;
      if (
        request.kind === 'rename' &&
        !(await lockOrganization(transaction, request.data.organizationId))
      ) {
        return failure(messages.workspace.errors.unavailable);
      }

      const success: WorkspaceResult = {
        response: 'success',
        data: { organizationId },
        message: messages.workspace[operation === 'rename' ? 'renamed' : 'selected'],
      };
      if (operation === 'reset') {
        if (
          !account.activeOrganizationId ||
          (await lockWorkspaceRole(session.user.id, account.activeOrganizationId, transaction))
        ) {
          return success;
        }
      } else if (organizationId !== null) {
        const role = await lockWorkspaceRole(session.user.id, organizationId, transaction);
        if (!role) {
          return failure(messages.workspace.errors.unavailable);
        }
        if (operation === 'rename' && !canRenameOrganization(role)) {
          return failure(messages.workspace.errors.forbidden);
        }
      }

      // Better Auth shares the locked transaction and checks its own permissions.
      const adapter = prismaAdapter(transaction, { provider: 'postgresql' })(auth.options);
      return runWithAdapter(adapter, async (): Promise<WorkspaceResult> => {
        if (request.kind === 'rename') {
          const { organizationId: targetId, name } = request.data;
          await auth.api.updateOrganization({
            headers: authHeaders,
            body: { organizationId: targetId, data: { name } },
          });
        } else {
          await auth.api.setActiveOrganization({ headers: authHeaders, body: { organizationId } });
        }
        return success;
      });
    });
  } catch (error) {
    if (isAPIError(error)) {
      if (error.statusCode === 401) {
        return failure(messages.workspace.errors.session);
      }
      if (
        error.body?.code === 'USER_IS_NOT_A_MEMBER_OF_THE_ORGANIZATION' ||
        error.body?.code === 'ORGANIZATION_NOT_FOUND'
      ) {
        return failure(messages.workspace.errors.unavailable);
      }
      if (error.statusCode === 403) {
        return failure(messages.workspace.errors.forbidden);
      }
    }
    reportError(error, { area: `organizations.workspace.${operation}` });
    return failure(
      messages.workspace.errors[operation === 'rename' ? 'renameFailed' : 'changeFailed'],
    );
  }
}

/** Persists the requested membership or returns to personal space. */
export async function changeWorkspaceAction(input: unknown) {
  return mutateWorkspace(input, 'select');
}

/** Renames the requested organization after checking its membership role. */
export async function renameOrganizationAction(input: unknown) {
  return mutateWorkspace(input, 'rename');
}

/** Clears a saved selection only if its membership is still unavailable. */
export async function resetUnavailableWorkspaceAction() {
  return mutateWorkspace({ organizationId: null }, 'reset');
}
