'use server';

import { cookies, headers } from 'next/headers';
import { runWithAdapter } from '@better-auth/core/context';
import { Prisma } from '@prisma/client';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { isAPIError } from 'better-auth/api';
import { auth, getSession } from '@/lib/auth';
import { PROJECT_LOCALE } from '@/lib/i18n/project-locale';
import { getRequestLocale } from '@/lib/i18n/server';
import { prisma } from '@/lib/prisma';
import { reportError } from '@/lib/report-error';
import { organizationMessages } from '../messages';
import { createOrganizationSchema } from '../organization-schema';

// Only fields the form needs leave the server.
export type CreateOrganizationResult =
  | {
      response: 'success';
      message: string;
      data: { name: string; slug: string };
    }
  | { response: 'error'; message: string; data: null };

/** Creates the organization and its owner membership in one PostgreSQL transaction. */
export async function createOrganizationAction(input: unknown): Promise<CreateOrganizationResult> {
  let messages = organizationMessages[PROJECT_LOCALE];
  const failure = (message: string): CreateOrganizationResult => ({
    response: 'error',
    message,
    data: null,
  });

  try {
    messages = organizationMessages[await getRequestLocale()];
    const session = await getSession();
    if (!session) {
      return failure(messages.errors.session);
    }
    const fields = createOrganizationSchema(messages.validation).safeParse(input);
    if (!fields.success) {
      return failure(messages.errors.invalid);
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
      const user = await transaction.user.findUnique({
        where: { id: session.user.id },
        select: { status: true, emailVerified: true },
      });
      if (user?.status !== 'active') {
        return failure(messages.errors.inactive);
      }
      if (!user.emailVerified) {
        return failure(messages.errors.unverified);
      }

      // Use the same connection for the eligibility check and Better Auth's two writes.
      const adapter = prismaAdapter(transaction, { provider: 'postgresql' })(auth.options);
      const { name, slug } = await runWithAdapter(adapter, () =>
        auth.api.createOrganization({
          headers: authHeaders,
          body: { ...fields.data, keepCurrentActiveOrganization: true },
        }),
      );
      return {
        response: 'success',
        message: messages.form.success,
        data: { name, slug },
      };
    });
  } catch (error) {
    if (isAPIError(error)) {
      if (error.statusCode === 401) {
        return failure(messages.errors.session);
      }
      if (error.body?.code === 'ORGANIZATION_ALREADY_EXISTS') {
        return failure(messages.errors.slugTaken);
      }
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return failure(messages.errors.slugTaken);
    }
    reportError(error, { area: 'organizations.create' });
    return failure(messages.errors.unexpected);
  }
}
