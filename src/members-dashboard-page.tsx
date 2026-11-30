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
import { StatusNotice } from '@/components/status-notice';
import { Button } from '@/components/ui/button';
import { normalizeListingQuery } from '@/helpers/lists/listing';
import { getSession } from '@/lib/auth';
import { getRequestLocale } from '@/lib/i18n/server';
import { prefetchListState } from '@/lib/lists/prefetch-list-state';
import { OrganizationMembersList } from './components/organization-members-list';
import { readMemberAccess } from './members/access';
import { membersListing, membersQueryOptions } from './members/list-query';
import { readMembersPage } from './members/read-page';
import { memberScopeId } from './members/schema';
import { organizationMessages } from './messages';
import { workspaceSection } from './workspaces/workspace-routes';

// The route scopes the directory and carries the current list controls in its URL.
interface MembersDashboardProps {
  params: Promise<{ organizationId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/** Opens the directory for managers and routes basic members to their membership settings. */
export default async function MembersDashboardPage({
  params,
  searchParams,
}: MembersDashboardProps) {
  const session = await getSession();
  if (!session) {
    redirect('/auth/login');
  }
  const [locale, route, requestQuery] = await Promise.all([
    getRequestLocale(),
    params,
    searchParams,
  ]);
  const { members: copy, invitations } = organizationMessages[locale];
  const target = memberScopeId.safeParse(route.organizationId);
  const membership = target.success ? await readMemberAccess(session, target.data) : null;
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
  if (membership.role === 'member') {
    redirect(workspaceSection('settings', membership.id));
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
  const query = normalizeListingQuery(urlQuery, membersListing);
  const state = await prefetchListState({
    definition: membersListing,
    query,
    page: {
      queryKey: membersQueryOptions(userId, organizationId, query).queryKey,
      read: (input: Parameters<typeof readMembersPage>[2]) =>
        readMembersPage(userId, organizationId, input),
    },
  });
  return (
    <>
      <PageHeader>
        <PageHeaderTitle>{copy.title}</PageHeaderTitle>
        <PageHeaderDescription>{membership.name}</PageHeaderDescription>
        <PageHeaderActions>
          <Button asChild>
            <Link href={workspaceSection('invitations', organizationId)}>{invitations.create}</Link>
          </Button>
        </PageHeaderActions>
      </PageHeader>
      <HydrationBoundary state={state}>
        <OrganizationMembersList
          key={organizationId}
          locale={locale}
          userId={userId}
          organizationId={organizationId}
          viewerRole={membership.role}
        />
      </HydrationBoundary>
    </>
  );
}
