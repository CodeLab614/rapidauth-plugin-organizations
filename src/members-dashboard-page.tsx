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
import { PanelHeading } from '@/components/panel-heading';
import { Button } from '@/components/ui/button';
import { getSession } from '@/lib/auth';
import { getRequestLocale } from '@/lib/i18n/server';
import { prefetchListState } from '@/lib/lists/prefetch-list-state';
import { LeaveOrganizationButton } from './components/leave-organization-button';
import { OrganizationMembersList } from './components/organization-members-list';
import { canLeaveOrganization, readMemberAccess } from './members/access';
import { membersKey, membersListing, membersQuery } from './members/list-query';
import { readMembersPage } from './members/read-page';
import { memberScopeId } from './members/schema';
import { organizationMessages } from './messages';

// The route points to the organization being managed.
interface MembersDashboardProps {
  params: Promise<{ organizationId: string }>;
}

/** Shows the organization manager and the current account's leave control. */
export default async function MembersDashboardPage({ params }: MembersDashboardProps) {
  const session = await getSession();
  if (!session) {
    redirect('/auth/login');
  }
  const [locale, route] = await Promise.all([getRequestLocale(), params]);
  const copy = organizationMessages[locale];
  const target = memberScopeId.safeParse(route.organizationId);
  const membership = target.success ? await readMemberAccess(session, target.data) : null;
  const header = (
    <PageHeader>
      <PageHeaderTitle>{copy.members.title}</PageHeaderTitle>
      {membership ? <PageHeaderDescription>{membership.name}</PageHeaderDescription> : null}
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
          <p role="alert">{copy.members.errors.forbidden}</p>
        </Panel>
      </>
    );
  }

  const userId = session.user.id;
  const organizationId = membership.id;
  const viewerRole = membership.role;
  const [canLeave, state] = await Promise.all([
    canLeaveOrganization(organizationId, viewerRole),
    viewerRole !== 'member'
      ? prefetchListState({
          definition: membersListing,
          query: membersQuery,
          page: {
            queryKey: membersKey(userId, organizationId),
            read: (query: Parameters<typeof readMembersPage>[2]) =>
              readMembersPage(userId, organizationId, query),
          },
        })
      : undefined,
  ]);
  return (
    <>
      {header}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-3">
        <Panel className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <PanelHeading title={copy.workspace.roles[viewerRole]} />
            <p className="mt-1 text-sm text-muted-foreground">{session.user.name}</p>
          </div>
          <LeaveOrganizationButton
            locale={locale}
            userId={userId}
            organizationId={organizationId}
            canLeave={canLeave}
          />
        </Panel>
        {viewerRole !== 'member' ? (
          <HydrationBoundary state={state}>
            <OrganizationMembersList
              locale={locale}
              userId={userId}
              organizationId={organizationId}
              viewerRole={viewerRole}
            />
          </HydrationBoundary>
        ) : null}
      </div>
    </>
  );
}
