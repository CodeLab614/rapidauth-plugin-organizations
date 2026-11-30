import { redirect } from 'next/navigation';
import {
  PageHeader,
  PageHeaderDescription,
  PageHeaderTitle,
} from '@/components/dashboard/page-header';
import { Panel } from '@/components/panel';
import { PanelHeading } from '@/components/panel-heading';
import { StatusBadge } from '@/components/status-badge';
import { getSession } from '@/lib/auth';
import { getRequestLocale } from '@/lib/i18n/server';
import { LeaveOrganizationButton } from './components/leave-organization-button';
import { RenameOrganizationForm } from './components/rename-organization-form';
import { WorkspaceMark } from './components/workspace-mark';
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
  const { form, members, workspace } = organizationMessages[locale];
  const canLeave = await canLeaveOrganization(active.id, active.role);

  return (
    <>
      <PageHeader>
        <PageHeaderTitle>{workspace.settings}</PageHeaderTitle>
        <PageHeaderDescription>{active.name}</PageHeaderDescription>
      </PageHeader>
      <div className="flex flex-col gap-3">
        <Panel className="flex flex-col gap-4">
          <PanelHeading title={workspace.details} />
          <div className="flex items-center gap-4">
            <WorkspaceMark name={active.name} large />
            <dl className="min-w-0">
              <dt className="text-[13px] text-muted-foreground">{form.slug}</dt>
              <dd className="font-mono text-sm wrap-break-word">{active.slug}</dd>
            </dl>
          </div>
          {canRenameOrganization(active.role) ? (
            <RenameOrganizationForm
              key={active.id}
              locale={locale}
              userId={session.user.id}
              organization={active}
            />
          ) : null}
        </Panel>
        <Panel className="flex flex-col gap-4">
          <PanelHeading title={workspace.membership} />
          <div className="flex flex-wrap items-start justify-between gap-4">
            <dl className="flex flex-col items-start gap-2">
              <dt className="text-[13px] text-muted-foreground">{members.role}</dt>
              <dd>
                <StatusBadge
                  variant="pill"
                  tone={active.role === 'member' ? 'neutral' : 'info'}
                  label={workspace.roles[active.role]}
                />
              </dd>
            </dl>
            <LeaveOrganizationButton
              key={active.id}
              locale={locale}
              userId={session.user.id}
              organizationId={active.id}
              canLeave={canLeave}
            />
          </div>
        </Panel>
      </div>
    </>
  );
}
