import { HydrationBoundary } from '@tanstack/react-query';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import {
  PageHeader,
  PageHeaderActions,
  PageHeaderDescription,
  PageHeaderTitle,
} from '@/components/dashboard/page-header';
import { Panel } from '@/components/panel';
import { Button } from '@/components/ui/button';
import { getSession } from '@/lib/auth';
import { getRequestLocale } from '@/lib/i18n/server';
import { prefetchListState } from '@/lib/lists/prefetch-list-state';
import { InvitationList } from './components/invitation-list';
import { InvitePersonForm } from './components/invite-person-form';
import { readInvitationAccess } from './invitations/access';
import { invitationsKey, invitationsListing, invitationsQuery } from './invitations/list-query';
import { readInvitationsPage } from './invitations/read-page';
import { invitationOrganizationId } from './invitations/schema';
import { organizationMessages } from './messages';

// The dashboard route identifies the organization explicitly.
interface InvitationsDashboardProps {
  params: Promise<{ organizationId: string }>;
}

/** Shows an organization's invitation manager after checking the viewer's role there. */
export default async function InvitationsDashboardPage({ params }: InvitationsDashboardProps) {
  const session = await getSession();
  if (!session) {
    redirect('/auth/login');
  }
  const [locale, route] = await Promise.all([getRequestLocale(), params]);
  const copy = organizationMessages[locale];
  const target = invitationOrganizationId.safeParse(route.organizationId);
  const membership = target.success ? await readInvitationAccess(session, target.data) : null;
  const header = (
    <PageHeader>
      <PageHeaderTitle>{copy.invitations.title}</PageHeaderTitle>
      <PageHeaderDescription>
        {membership?.name ?? copy.invitations.description}
      </PageHeaderDescription>
      <PageHeaderActions>
        <Button variant="piece" asChild>
          <Link href="/dashboard/extensions/organizations">{copy.navigation.title}</Link>
        </Button>
      </PageHeaderActions>
    </PageHeader>
  );
  if (!membership) {
    return (
      <>
        {header}
        <Panel>
          <p role="alert">{copy.invitations.errors.forbidden}</p>
        </Panel>
      </>
    );
  }

  const userId = session.user.id;
  const organizationId = membership.id;
  const state = await prefetchListState({
    definition: invitationsListing,
    query: invitationsQuery,
    page: {
      queryKey: invitationsKey(userId, organizationId),
      read: (query: Parameters<typeof readInvitationsPage>[2]) =>
        readInvitationsPage(userId, organizationId, query),
    },
  });

  return (
    <>
      {header}
      <HydrationBoundary state={state}>
        <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-3">
          <InvitePersonForm locale={locale} userId={userId} organizationId={organizationId} />
          <InvitationList locale={locale} userId={userId} organizationId={organizationId} />
        </div>
      </HydrationBoundary>
    </>
  );
}
