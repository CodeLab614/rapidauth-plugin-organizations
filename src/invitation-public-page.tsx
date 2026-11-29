import Link from 'next/link';
import { AuthCard } from '@/components/auth/auth-card';
import { PublicShell } from '@/components/public-shell';
import { Button } from '@/components/ui/button';
import { getSession } from '@/lib/auth';
import { getRequestLocale } from '@/lib/i18n/server';
import { AcceptOrganizationInvitation } from './components/accept-organization-invitation';
import { invitationIdSchema } from './invitations/schema';
import { organizationMessages } from './messages';

// Email links carry an opaque invitation identifier.
interface InvitationPublicProps {
  searchParams: Promise<{ id?: string | string[] }>;
}

/** Guides recipients to the signed-in acceptance step without exposing invitation details publicly. */
export default async function OrganizationInvitationPage({ searchParams }: InvitationPublicProps) {
  const [session, locale, query] = await Promise.all([
    getSession(),
    getRequestLocale(),
    searchParams,
  ]);
  const copy = organizationMessages[locale].invitations;
  const invitationId = invitationIdSchema.safeParse(query.id);
  let content = (
    <>
      <Button asChild>
        <Link href="/auth/login">{copy.signIn}</Link>
      </Button>
      <Button variant="piece" asChild>
        <Link href="/auth/register">{copy.register}</Link>
      </Button>
    </>
  );
  if (!invitationId.success) {
    content = <p role="alert">{copy.errors.unavailable}</p>;
  } else if (session) {
    content = <AcceptOrganizationInvitation invitationId={invitationId.data} locale={locale} />;
  }
  return (
    <PublicShell mainClassName="grid place-items-start justify-items-center py-6 sm:place-items-center">
      <div lang={locale} className="w-full max-w-md">
        <AuthCard
          icon="mail"
          title={copy.publicTitle}
          description={session ? copy.publicDescription : copy.guest}
        >
          {content}
        </AuthCard>
      </div>
    </PublicShell>
  );
}
