'use client';

import { useCallback } from 'react';
import Link from 'next/link';
import { Mail, UserRoundX, Users } from 'lucide-react';
import { BarBreakdown } from '@/components/bar-breakdown';
import { getFormatters } from '@/components/formatters';
import { ListRow } from '@/components/list-row';
import { MetricCard, MetricCardLabel, MetricCardValue, MetricGrid } from '@/components/metric-card';
import { Panel } from '@/components/panel';
import { PanelHeading } from '@/components/panel-heading';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { getInitials } from '@/helpers/get-initials';
import type { Locale } from '@/lib/i18n/locale';
import { organizationMessages } from '../messages';
import type { OrganizationOverviewData } from '../workspaces/types';
import { workspaceSection } from '../workspaces/workspace-routes';

// Stable role categories and their colors from the dashboard palette.
const ROLE_COLORS = [
  { key: 'owner', color: 'data-violet' },
  { key: 'admin', color: 'data-teal' },
  { key: 'member', color: 'data-orange' },
] as const;

// The server supplies the authorized counts and the recent membership preview.
interface OrganizationOverviewProps {
  organizationId: string;
  locale: Locale;
  data: OrganizationOverviewData;
}

/** Shows workspace metrics and the team using the same components as the main dashboard. */
export function OrganizationOverview({ organizationId, locale, data }: OrganizationOverviewProps) {
  const { overview, workspace } = organizationMessages[locale];
  const format = getFormatters(locale);
  const formatMetric = useCallback((value: number) => format.number(value, 'integer'), [format]);
  const activeCount = data.roles.owner + data.roles.admin + data.roles.member;
  const items = ROLE_COLORS.map(({ key, color }) => ({
    key,
    color,
    label: workspace.roles[key],
    value: data.roles[key],
  }));

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <MetricGrid className="grid-cols-1 sm:grid-cols-3 lg:grid-cols-3">
        <MetricCard>
          <MetricCardLabel icon={<Users aria-hidden="true" strokeWidth={1.5} />}>
            {overview.activeMembers}
          </MetricCardLabel>
          <MetricCardValue value={activeCount} formatter={formatMetric} />
        </MetricCard>
        <MetricCard>
          <MetricCardLabel icon={<Mail aria-hidden="true" strokeWidth={1.5} />}>
            {overview.pendingInvitations}
          </MetricCardLabel>
          <MetricCardValue value={data.pending} formatter={formatMetric} />
        </MetricCard>
        <MetricCard>
          <MetricCardLabel icon={<UserRoundX aria-hidden="true" strokeWidth={1.5} />}>
            {overview.suspendedMembers}
          </MetricCardLabel>
          <MetricCardValue value={data.suspended} formatter={formatMetric} />
        </MetricCard>
      </MetricGrid>
      <div className="grid gap-3 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <Panel className="flex min-w-0 flex-col gap-5">
          <PanelHeading title={overview.teamByRole} />
          <BarBreakdown items={items} totalCaption={overview.activeMemberCaption} />
        </Panel>
        <Panel className="flex min-w-0 flex-col gap-4">
          <PanelHeading title={overview.recentMembers}>
            <Button asChild variant="ghost" size="sm">
              <Link href={workspaceSection('members', organizationId)}>{overview.openMembers}</Link>
            </Button>
          </PanelHeading>
          {data.recentMembers.length ? (
            <ul className="flex flex-col gap-1">
              {data.recentMembers.map((member) => (
                <ListRow
                  key={member.id}
                  label={member.name}
                  description={workspace.roles[member.role]}
                  icon={
                    <Avatar aria-hidden="true" className="size-8">
                      <AvatarFallback className="text-xs">
                        {getInitials(member.name)}
                      </AvatarFallback>
                    </Avatar>
                  }
                  className="px-0"
                >
                  <time
                    dateTime={member.joinedAt}
                    className="shrink-0 text-xs text-muted-foreground tabular-nums"
                  >
                    {format.date(new Date(member.joinedAt), 'dayMonthYear', { timeZone: 'UTC' })}
                  </time>
                </ListRow>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">{overview.noRecentMembers}</p>
          )}
        </Panel>
      </div>
    </div>
  );
}
