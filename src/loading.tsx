'use client';

import { PageHeader, PageHeaderActions } from '@/components/dashboard/page-header';
import { useLocale } from '@/components/i18n';
import { Panel } from '@/components/panel';
import {
  MetricCardSkeleton,
  PanelHeadingSkeleton,
  TableRowsSkeleton,
} from '@/components/skeletons';
import { Skeleton } from '@/components/ui/skeleton';
import { organizationMessages } from './messages';

// Mirrors the metrics shown to a workspace manager in the overview.
const OVERVIEW_METRICS = ['members', 'invitations', 'suspended'];

/** Matches the organization overview while Next.js loads the destination. */
export default function Loading() {
  const { workspace } = organizationMessages[useLocale()];
  return (
    <div role="status" aria-busy="true" aria-label={workspace.loadingOverview}>
      <PageHeader>
        <div className="flex min-w-0 items-center gap-4" aria-hidden="true">
          <Skeleton className="size-14 shrink-0 rounded-xl" />
          <div className="flex min-w-0 flex-col gap-2">
            <Skeleton className="h-7 w-40 max-w-full" />
            <Skeleton className="h-4 w-24 max-w-full" />
          </div>
        </div>
        <PageHeaderActions aria-hidden="true">
          <Skeleton className="h-9 w-28" />
        </PageHeaderActions>
      </PageHeader>
      <div className="grid gap-3 sm:grid-cols-3" aria-hidden="true">
        {OVERVIEW_METRICS.map((metric) => (
          <MetricCardSkeleton key={metric} />
        ))}
      </div>
      <div
        className="mt-3 grid gap-3 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]"
        aria-hidden="true"
      >
        <Panel className="flex flex-col gap-4">
          <PanelHeadingSkeleton />
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-2.5 w-full" />
          <TableRowsSkeleton columns={['60%', '25%']} rows={3} />
        </Panel>
        <Panel className="flex flex-col gap-4">
          <PanelHeadingSkeleton />
          <TableRowsSkeleton columns={['65%', '30%']} rows={4} />
        </Panel>
      </div>
    </div>
  );
}
