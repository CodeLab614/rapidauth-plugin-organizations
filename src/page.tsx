import { HydrationBoundary } from '@tanstack/react-query';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import {
  PageHeader,
  PageHeaderDescription,
  PageHeaderTitle,
} from '@/components/dashboard/page-header';
import { Panel } from '@/components/panel';
import { PanelHeading } from '@/components/panel-heading';
import { Button } from '@/components/ui/button';
import { getSession } from '@/lib/auth';
import { getRequestLocale } from '@/lib/i18n/server';
import { prefetchListState } from '@/lib/lists/prefetch-list-state';
import { CreateOrganizationForm } from './components/create-organization-form';
import { RenameOrganizationForm } from './components/rename-organization-form';
import { WorkspaceSwitcher } from './components/workspace-switcher';
import { organizationMessages } from './messages';
import { canManageInvitations } from './invitations/access';
import {
  membershipsListing,
  membershipsQuery,
  membershipsQueryKey,
} from './workspaces/memberships-query';
import { readMembershipsPage } from './workspaces/read-memberships-page';
import { readOrganizationMembership, readWorkspaceAccount } from './workspaces/read-workspace';
import { canRenameOrganization } from './workspaces/schemas';

/** Renders the request's verified workspace and hydrates the account's membership directory. */
export default async function OrganizationsPage() {
  const session = await getSession();
  if (!session) {
    redirect('/auth/login');
  }
  const [locale, account] = await Promise.all([getRequestLocale(), readWorkspaceAccount(session)]);
  const { page, workspace, invitations, members } = organizationMessages[locale];
  const header = (
    <PageHeader>
      <PageHeaderTitle>{page.title}</PageHeaderTitle>
      <PageHeaderDescription>{page.description}</PageHeaderDescription>
    </PageHeader>
  );
  if (!account) {
    return (
      <>
        {header}
        <Panel>
          <p role="alert">{workspace.errors.inactive}</p>
        </Panel>
      </>
    );
  }

  const userId = session.user.id;
  const [active, state] = await Promise.all([
    account.activeOrganizationId
      ? readOrganizationMembership(userId, account.activeOrganizationId)
      : null,
    prefetchListState({
      definition: membershipsListing,
      query: membershipsQuery,
      page: {
        queryKey: membershipsQueryKey(userId),
        read: (query: Parameters<typeof readMembershipsPage>[1]) =>
          readMembershipsPage(userId, query),
      },
    }),
  ]);

  return (
    <>
      {header}
      <HydrationBoundary state={state}>
        <div className="flex min-w-0 flex-col gap-3">
          <Panel className="flex max-w-2xl flex-wrap items-center justify-between gap-4">
            <div className="min-w-0">
              <PanelHeading title={workspace.title} />
              <p aria-live="polite" className="mt-2 break-words text-sm font-medium">
                {active?.name ?? workspace.personal}
              </p>
              {active ? (
                <p className="text-sm text-muted-foreground">{workspace.roles[active.role]}</p>
              ) : null}
            </div>
            <div className="flex flex-wrap gap-2">
              {active ? (
                <Button variant="piece" asChild>
                  <Link
                    href={`/dashboard/extensions/organizations/members/${encodeURIComponent(active.id)}`}
                  >
                    {members.title}
                  </Link>
                </Button>
              ) : null}
              {active && canManageInvitations(active.role) ? (
                <Button variant="piece" asChild>
                  <Link
                    href={`/dashboard/extensions/organizations/invitations/${encodeURIComponent(active.id)}`}
                  >
                    {invitations.title}
                  </Link>
                </Button>
              ) : null}
              <WorkspaceSwitcher
                locale={locale}
                userId={userId}
                activeId={active?.id ?? null}
                resetSelection={Boolean(account.activeOrganizationId && !active)}
              />
            </div>
          </Panel>
          {active && canRenameOrganization(active.role) ? (
            <RenameOrganizationForm
              key={`${locale}:${active.id}`}
              locale={locale}
              userId={userId}
              organization={active}
            />
          ) : null}
          <CreateOrganizationForm key={locale} locale={locale} userId={userId} />
        </div>
      </HydrationBoundary>
    </>
  );
}
