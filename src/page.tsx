import { redirect } from 'next/navigation';
import Link from 'next/link';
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
import { organizationMessages } from './messages';
import { workspaceSection } from './workspaces/workspace-routes';
import { OrganizationOverview } from './components/organization-overview';
import { readWorkspaceSelection } from './workspaces/read-selection';
import { readOrganizationOverview } from './workspaces/read-overview';
import { WorkspaceMark } from './components/workspace-mark';
import { canManageInvitations } from './invitations/access';

/** Shows an organization overview with the actions and counts its viewer can access. */
export default async function OrganizationsPage() {
  const session = await getSession();
  if (!session) {
    redirect('/auth/login');
  }
  const [locale, { active }] = await Promise.all([
    getRequestLocale(),
    readWorkspaceSelection(session.user.id, session.session.id),
  ]);
  if (!active) {
    redirect('/dashboard');
  }

  const { form, workspace, overview, invitations } = organizationMessages[locale];
  const manager = canManageInvitations(active.role);
  const data = manager ? await readOrganizationOverview(active.id, session.user.id) : null;

  return (
    <>
      <PageHeader>
        <div className="flex min-w-0 items-center gap-4">
          <WorkspaceMark name={active.name} large />
          <div className="min-w-0">
            <PageHeaderTitle>{active.name}</PageHeaderTitle>
            <PageHeaderDescription>{workspace.roles[active.role]}</PageHeaderDescription>
          </div>
        </div>
        {manager ? (
          <PageHeaderActions>
            <Button asChild>
              <Link href={workspaceSection('invitations', active.id)}>{invitations.create}</Link>
            </Button>
          </PageHeaderActions>
        ) : null}
      </PageHeader>
      {data ? (
        <OrganizationOverview organizationId={active.id} locale={locale} data={data} />
      ) : (
        <Panel className="flex max-w-xl flex-col gap-5">
          <PanelHeading title={workspace.membership} description={workspace.openSettings}>
            <Button asChild variant="piece">
              <Link href={workspaceSection('settings', active.id)}>{overview.openSettings}</Link>
            </Button>
          </PanelHeading>
          <dl>
            <dt className="text-xs text-muted-foreground">{form.slug}</dt>
            <dd className="mt-1 break-all font-mono text-sm">{active.slug}</dd>
          </dl>
        </Panel>
      )}
    </>
  );
}
