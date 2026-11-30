import { HydrationBoundary } from '@tanstack/react-query';
import { redirect } from 'next/navigation';
import {
  PageHeader,
  PageHeaderActions,
  PageHeaderDescription,
  PageHeaderTitle,
} from '@/components/dashboard/page-header';
import { Panel } from '@/components/panel';
import { StatusNotice } from '@/components/status-notice';
import { normalizeListingQuery } from '@/helpers/lists/listing';
import { getSession } from '@/lib/auth';
import { getRequestLocale } from '@/lib/i18n/server';
import { prefetchListState } from '@/lib/lists/prefetch-list-state';
import { InvitationList } from './components/invitation-list';
import { InvitePersonDialog } from './components/invite-person-form';
import { readInvitationAccess } from './invitations/access';
import { invitationsListing, invitationsQueryOptions } from './invitations/list-query';
import { readInvitationsPage } from './invitations/read-page';
import { invitationOrganizationId } from './invitations/schema';
import { organizationMessages } from './messages';

// The dashboard route identifies the organization explicitly.
interface InvitationsDashboardProps {
  params: Promise<{ organizationId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/** Shows an organization's invitation manager after checking the viewer's role there. */
export default async function InvitationsDashboardPage({
  params,
  searchParams,
}: InvitationsDashboardProps) {
  const session = await getSession();
  if (!session) {
    redirect('/auth/login');
  }
  const [locale, route, requestQuery] = await Promise.all([
    getRequestLocale(),
    params,
    searchParams,
  ]);
  const { invitations: copy } = organizationMessages[locale];
  const target = invitationOrganizationId.safeParse(route.organizationId);
  const membership = target.success ? await readInvitationAccess(session, target.data) : null;
  if (!membership) {
    return (
      <>
        <PageHeader>
          <PageHeaderTitle>{copy.title}</PageHeaderTitle>
        </PageHeader>
        <Panel>
          <StatusNotice tone="error" title={copy.errors.forbidden} />
        </Panel>
      </>
    );
  }

  const userId = session.user.id;
  const organizationId = membership.id;
  const urlQuery = new URLSearchParams();
  for (const [key, value] of Object.entries(requestQuery)) {
    const first = Array.isArray(value) ? value[0] : value;
    if (first !== undefined) {
      urlQuery.set(key, first);
    }
  }
  const query = normalizeListingQuery(urlQuery, invitationsListing);
  const state = await prefetchListState({
    definition: invitationsListing,
    query,
    page: {
      queryKey: invitationsQueryOptions(userId, organizationId, query).queryKey,
      read: (input: Parameters<typeof readInvitationsPage>[2]) =>
        readInvitationsPage(userId, organizationId, input),
    },
  });

  return (
    <>
      <PageHeader>
        <PageHeaderTitle>{copy.title}</PageHeaderTitle>
        <PageHeaderDescription>{membership.name}</PageHeaderDescription>
        <PageHeaderActions>
          <InvitePersonDialog
            key={organizationId}
            locale={locale}
            userId={userId}
            organizationId={organizationId}
          />
        </PageHeaderActions>
      </PageHeader>
      <HydrationBoundary state={state}>
        <InvitationList
          key={organizationId}
          locale={locale}
          userId={userId}
          organizationId={organizationId}
        />
      </HydrationBoundary>
    </>
  );
}
