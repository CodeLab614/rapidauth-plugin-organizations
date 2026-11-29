import { isAPIError } from 'better-auth/api';
import { cookies, headers } from 'next/headers';
import { getSession } from '@/lib/auth';
import type { Locale } from '@/lib/i18n/locale';
import { PROJECT_LOCALE } from '@/lib/i18n/project-locale';
import { getRequestLocale } from '@/lib/i18n/server';
import { reportError } from '@/lib/report-error';
import { organizationMessages } from '../messages';
import type { InvitationResult } from './types';

// Recognized error messages stay in the plugin catalogs.
type InvitationErrorCode = keyof typeof organizationMessages.en.invitations.errors;

/** Carries a domain error code without exposing database or provider internals. */
export class InvitationError extends Error {
  constructor(readonly code: InvitationErrorCode) {
    super(code);
    this.name = 'InvitationError';
  }
}

// The signed-in request and its locale for the server action.
interface InvitationRequest {
  session: NonNullable<Awaited<ReturnType<typeof getSession>>>;
  locale: Locale;
  headers: Headers;
}

// Expected Better Auth errors get localized feedback.
const apiErrors: Partial<Record<string, InvitationErrorCode>> = {
  INVITATION_NOT_FOUND: 'unavailable',
  ORGANIZATION_NOT_FOUND: 'unavailable',
  MEMBER_NOT_FOUND: 'forbidden',
  USER_IS_ALREADY_A_MEMBER_OF_THIS_ORGANIZATION: 'alreadyMember',
  USER_IS_ALREADY_INVITED_TO_THIS_ORGANIZATION: 'alreadyInvited',
  YOU_ARE_NOT_THE_RECIPIENT_OF_THE_INVITATION: 'wrongEmail',
  EMAIL_VERIFICATION_REQUIRED_BEFORE_ACCEPTING_OR_REJECTING_INVITATION: 'unverified',
  INVITATION_LIMIT_REACHED: 'limit',
  ORGANIZATION_MEMBERSHIP_LIMIT_REACHED: 'limit',
};

/** Authenticates an invitation action and returns localized errors for expected rejections. */
export async function runInvitationAction(
  operation: 'manage' | 'accept',
  action: (request: InvitationRequest) => Promise<InvitationResult>,
): Promise<InvitationResult> {
  let locale = PROJECT_LOCALE;
  const fail = (code: InvitationErrorCode): InvitationResult => ({
    response: 'error',
    data: null,
    message: organizationMessages[locale].invitations.errors[code],
  });

  try {
    locale = await getRequestLocale();
    const session = await getSession();
    if (!session) {
      return fail('session');
    }
    const [requestHeaders, requestCookies] = await Promise.all([headers(), cookies()]);
    const authHeaders = new Headers(requestHeaders);
    const cookie = requestCookies.toString();
    if (cookie) {
      authHeaders.set('cookie', cookie);
    } else {
      authHeaders.delete('cookie');
    }
    return await action({ session, locale, headers: authHeaders });
  } catch (error) {
    if (error instanceof InvitationError) {
      return fail(error.code);
    }
    if (isAPIError(error)) {
      const code: unknown = error.body?.code;
      if (typeof code === 'string' && apiErrors[code]) {
        return fail(apiErrors[code]);
      }
      if (error.statusCode === 401) {
        return fail('session');
      }
      if (error.statusCode === 403) {
        return fail('forbidden');
      }
    }
    reportError(error, { area: `organizations.invitations.${operation}` });
    return fail('unexpected');
  }
}
