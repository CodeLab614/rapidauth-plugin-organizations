import { redirect } from 'next/navigation';
import {
  PageHeader,
  PageHeaderDescription,
  PageHeaderTitle,
} from '@/components/dashboard/page-header';
import { Panel } from '@/components/panel';
import { PanelHeading } from '@/components/panel-heading';
import { getSession } from '@/lib/auth';
import { getRequestLocale } from '@/lib/i18n/server';
import { LeaveOrganizationButton } from './components/leave-organization-button';
import { RenameOrganizationForm } from './components/rename-organization-form';
import { canLeaveOrganization, readMemberAccess } from './members/access';
import { organizationMessages } from './messages';
import { canRenameOrganization } from './workspaces/schemas';

/** Reuses organization settings and membership actions with their normal permission checks. */
export default async function OrganizationSettingsPage({
  params,
}: {
  params: Promise<{ organizationId: string }>;
}) {
  const session = await getSession();
  if (!session) {
    redirect('/auth/login');
  }
  const [{ organizationId }, locale] = await Promise.all([params, getRequestLocale()]);
  const active = await readMemberAccess(session, organizationId);
  if (!active) {
    redirect('/dashboard');
  }
  const { workspace } = organizationMessages[locale];
  const canLeave = await canLeaveOrganization(active.id, active.role);

  return (
    <>
      <PageHeader>
        <PageHeaderTitle>{workspace.settings}</PageHeaderTitle>
        <PageHeaderDescription>{active.name}</PageHeaderDescription>
      </PageHeader>
      <div className="flex max-w-2xl flex-col gap-3">
        {canRenameOrganization(active.role) ? (
          <RenameOrganizationForm locale={locale} userId={session.user.id} organization={active} />
        ) : null}
        <Panel className="flex flex-col items-start gap-4">
          <PanelHeading title={workspace.membership} />
          <LeaveOrganizationButton
            locale={locale}
            userId={session.user.id}
            organizationId={active.id}
            canLeave={canLeave}
          />
        </Panel>
      </div>
    </>
  );
}
