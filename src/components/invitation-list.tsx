'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Mail } from 'lucide-react';
import { toast } from 'sonner';
import {
  Content,
  ContentBody,
  ContentHeader,
  ContentReset,
  ContentRow,
} from '@/components/content';
import { DataTable, type DataTableColumn } from '@/components/data-table';
import { Filter, Filters } from '@/components/filters';
import { getFormatters } from '@/components/formatters';
import { Panel } from '@/components/panel';
import { Search } from '@/components/search';
import { StatusBadge } from '@/components/status-badge';
import { ListRequestError } from '@/helpers/lists/fetch-list-page';
import { useActionMutation } from '@/hooks/use-action-mutation';
import { useCursorQuery } from '@/hooks/use-cursor-query';
import { useListQuery } from '@/hooks/use-list-query';
import type { Locale } from '@/lib/i18n/locale';
import { manageOrganizationInvitationAction } from '../actions/manage-invitation';
import {
  invitationsKey,
  invitationsListing,
  invitationsQueryOptions,
} from '../invitations/list-query';
import type { InvitationRow } from '../invitations/types';
import { organizationMessages } from '../messages';
import { InvitationDetailsSheet } from './invitation-details-sheet';

// The listing is isolated by account and organization.
interface InvitationListProps {
  locale: Locale;
  organizationId: string;
  userId: string;
}

/** Defines the four native table columns, including the indexed send date. */
function getInvitationColumns(locale: Locale): DataTableColumn<InvitationRow>[] {
  const copy = organizationMessages[locale].invitations;
  const format = getFormatters(locale);
  return [
    {
      id: 'email',
      header: copy.emailLabel,
      width: 'minmax(12rem, 1fr)',
      skeletonWidth: '65%',
      cell: (row) => (
        <span className="flex min-w-0 items-center gap-3">
          <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-piece text-muted-foreground">
            <Mail className="size-4" strokeWidth={1.5} aria-hidden="true" />
          </span>
          <span className="truncate font-medium" title={row.email}>
            {row.email}
          </span>
        </span>
      ),
    },
    {
      id: 'status',
      header: copy.statusLabel,
      width: 'minmax(7.75rem, 0.36fr)',
      skeletonWidth: '45%',
      cell: (row) => (
        <StatusBadge
          variant="dot"
          tone={row.expired ? 'warning' : 'info'}
          label={row.expired ? copy.expired : copy.awaiting}
        />
      ),
    },
    {
      id: 'sent',
      header: copy.sentAt,
      sort: 'sent',
      width: 'minmax(7.25rem, 0.32fr)',
      skeletonWidth: '60%',
      cell: (row) => (
        <time dateTime={row.createdAt} className="text-sm text-muted-foreground">
          {format.date(new Date(row.createdAt), 'dayMonthYear', { timeZone: 'UTC' })}
        </time>
      ),
    },
    {
      id: 'expires',
      header: copy.expiresAt,
      width: 'minmax(7.25rem, 0.32fr)',
      skeletonWidth: '60%',
      cell: (row) => (
        <time dateTime={row.expiresAt} className="text-sm text-muted-foreground">
          {format.date(new Date(row.expiresAt), 'dayMonthYear', { timeZone: 'UTC' })}
        </time>
      ),
    },
  ];
}

/** Renders the filtered invitation directory and opens details from its rows. */
export function InvitationList({ locale, organizationId, userId }: InvitationListProps) {
  const copy = organizationMessages[locale].invitations;
  const router = useRouter();
  const panelRef = useRef<HTMLElement>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { query, onQueryChange, filtered } = useListQuery(invitationsListing);
  const list = useCursorQuery(
    invitationsQueryOptions(userId, organizationId, query),
    ({ rows }) => rows,
  );
  const mutation = useActionMutation(manageOrganizationInvitationAction, {
    invalidates: () => [invitationsKey(userId, organizationId)],
    refresh: true,
  });
  const error = mutation.error?.message;
  const safeError = Object.values(copy.errors).some((message) => message === error)
    ? error
    : copy.errors.unexpected;
  const accessDenied =
    list.error instanceof ListRequestError && [401, 403].includes(list.error.status);
  const rows = accessDenied ? [] : list.rows;
  const selected = rows.find(({ id }) => id === selectedId);

  const close = (invitationId: string) => {
    setSelectedId(null);
    requestAnimationFrame(() => {
      const panel = panelRef.current;
      const row = panel?.querySelector<HTMLElement>(
        `#organization-invitation-${CSS.escape(invitationId)}`,
      );
      (row ?? panel?.querySelector<HTMLInputElement>('input[type="search"]'))?.focus();
    });
  };
  const mutate = async (kind: 'resend' | 'cancel', row: InvitationRow) => {
    try {
      const outcome = await mutation.mutateAsync({ kind, organizationId, invitationId: row.id });
      close(row.id);
      if (kind === 'cancel') {
        toast.success(copy.canceled);
      } else if (outcome?.delivered === false) {
        toast.error(copy.deliveryFailed);
      } else {
        toast.success(copy.sent);
      }
    } catch {
      list.reload();
      router.refresh();
    }
  };

  return (
    <Panel ref={panelRef} className="flex min-h-0 min-w-0 flex-1 flex-col p-0">
      <Content
        definition={invitationsListing}
        query={query}
        onQueryChange={onQueryChange}
        status={list.status}
        filtered={filtered}
        fill
      >
        <ContentHeader
          className="pt-5"
          title={copy.pending}
          summary={copy.description}
          search={<Search placeholder={copy.search} ariaLabel={copy.search} />}
        >
          <ContentRow>
            <Filters>
              <Filter
                id="status"
                label={copy.statusLabel}
                options={{ pending: { label: copy.awaiting }, expired: { label: copy.expired } }}
              />
            </Filters>
            <ContentReset />
          </ContentRow>
        </ContentHeader>
        <ContentBody>
          <DataTable
            rows={rows}
            columns={getInvitationColumns(locale)}
            getKey={(row) => row.id}
            estimateSize={56}
            minWidth={560}
            hasMore={!accessDenied && list.hasMore}
            onEndReached={list.loadMore}
            onRetry={list.reload}
            rowProps={(row) => ({
              id: `organization-invitation-${row.id}`,
              'aria-haspopup': 'dialog',
            })}
            onRowClick={(row) => {
              mutation.reset();
              setSelectedId(row.id);
            }}
            messages={{
              empty: copy.empty,
              emptyFiltered: copy.emptyFiltered,
              ...(accessDenied ? { error: copy.errors.forbidden } : {}),
            }}
          />
        </ContentBody>
      </Content>
      {selected ? (
        <InvitationDetailsSheet
          key={selected.id}
          row={selected}
          locale={locale}
          pending={mutation.isPending}
          error={error ? safeError : undefined}
          onClose={() => close(selected.id)}
          onResend={() => mutate('resend', selected)}
          onCancelInvitation={() => mutate('cancel', selected)}
        />
      ) : null}
    </Panel>
  );
}
