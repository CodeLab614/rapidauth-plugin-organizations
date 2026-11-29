// The public invitation route is also the destination in email.
export const invitationPath = '/extensions/organizations/invitation';

// Better Auth measures the invitation lifetime in seconds.
export const invitationLifetimeSeconds = 7 * 24 * 60 * 60;

/** Creates the link from the configured public origin, independent of request headers. */
export function invitationUrl(id: string, origin = process.env.BETTER_AUTH_URL) {
  if (!origin) {
    throw new Error('The invitation origin is unavailable.');
  }
  const url = new URL(invitationPath, origin);
  url.searchParams.set('id', id);
  return url.toString();
}
