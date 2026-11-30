import { PageHeader, PageHeaderActions, PageHeaderTitle } from '@/components/dashboard/page-header';
import { ListScreenSkeleton } from '@/components/skeletons';
import { Skeleton } from '@/components/ui/skeleton';
import { getRequestLocale } from '@/lib/i18n/server';
import { organizationMessages } from './messages';

/** Matches the invitation table and toolbar while the dashboard route loads. */
export default async function InvitationsLoading() {
  const { invitations } = organizationMessages[await getRequestLocale()];
  return (
    <div
      role="status"
      aria-label={invitations.loading}
      aria-busy="true"
      className="flex min-h-0 flex-1 flex-col"
    >
      <PageHeader>
        <PageHeaderTitle>{invitations.title}</PageHeaderTitle>
        <Skeleton aria-hidden="true" className="mt-1 h-4 w-32" />
        <PageHeaderActions aria-hidden="true">
          <Skeleton className="h-9 w-32" />
        </PageHeaderActions>
      </PageHeader>
      <ListScreenSkeleton columns={['65%', '45%', '60%', '60%']} filters={1} />
    </div>
  );
}
