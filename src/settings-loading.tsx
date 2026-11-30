import { PageHeader, PageHeaderTitle } from '@/components/dashboard/page-header';
import { Panel } from '@/components/panel';
import { FormBlockSkeleton, PanelHeadingSkeleton } from '@/components/skeletons';
import { Skeleton } from '@/components/ui/skeleton';
import { getRequestLocale } from '@/lib/i18n/server';
import { organizationMessages } from './messages';

/** Reserves space for organization details and membership as the settings route loads. */
export default async function SettingsLoading() {
  const { workspace } = organizationMessages[await getRequestLocale()];
  return (
    <div role="status" aria-busy="true" aria-label={workspace.loadingSettings}>
      <PageHeader>
        <PageHeaderTitle>{workspace.settings}</PageHeaderTitle>
        <Skeleton aria-hidden="true" className="mt-1 h-4 w-32" />
      </PageHeader>
      <div className="flex flex-col gap-3" aria-hidden="true">
        <Panel className="flex flex-col gap-4">
          <PanelHeadingSkeleton />
          <div className="flex items-center gap-4">
            <Skeleton className="size-14 rounded-xl" />
            <div className="space-y-2">
              <Skeleton className="h-3.5 w-32" />
              <Skeleton className="h-4 w-24" />
            </div>
          </div>
          <div className="sm:w-1/2">
            <FormBlockSkeleton fields={1} />
          </div>
          <Skeleton className="h-10 w-32 self-end rounded-xl" />
        </Panel>
        <Panel className="flex flex-col gap-4">
          <PanelHeadingSkeleton />
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-2">
              <Skeleton className="h-3.5 w-12" />
              <Skeleton className="h-5 w-24 rounded-full" />
            </div>
            <Skeleton className="h-10 w-44 rounded-xl" />
          </div>
        </Panel>
      </div>
    </div>
  );
}
