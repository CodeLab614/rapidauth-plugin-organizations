'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Content, ContentBody, ContentHeader } from '@/components/content';
import { DataList } from '@/components/data-list';
import type { RowAction } from '@/components/data-table';
import { getFormatters } from '@/components/formatters';
import { Panel } from '@/components/panel';
import { PanelHeading } from '@/components/panel-heading';
import { ListRequestError } from '@/helpers/lists/fetch-list-page';
import { useActionMutation } from '@/hooks/use-action-mutation';
import { useCursorQuery } from '@/hooks/use-cursor-query';
import type { Locale } from '@/lib/i18n/locale';
import { manageOrganizationInvitationAction } from '../actions/manage-invitation';
import {
  invitationsKey,
  invitationsListing,
  invitationsQuery,
  invitationsQueryOptions,
} from '../invitations/list-query';
import type { InvitationRow } from '../invitations/types';
import { organizationMessages } from '../messages';

// The listing is isolated by the account and organization's IDs.
interface InvitationListProps {
  locale: Locale;
  organizationId: string;
  userId: string;
}

/** Lists pending links with expiry, resend and cancel actions. */
export function InvitationList({ locale, organizationId, userId }: InvitationListProps) {
  const copy = organizationMessages[locale].invitations;
  const formatters = getFormatters(locale);
  const router = useRouter();
  const [feedback, setFeedback] = useState<string | null>(null);
  const list = useCursorQuery(invitationsQueryOptions(userId, organizationId), ({ rows }) => rows);
  const mutation = useActionMutation(manageOrganizationInvitationAction, {
    invalidates: () => [invitationsKey(userId, organizationId)],
  });
  const mutate = (kind: 'resend' | 'cancel', row: InvitationRow) => {
    setFeedback(null);
    mutation.mutate(
      { kind, organizationId, invitationId: row.id },
      {
        onError: () => {
          list.reload();
          router.refresh();
        },
        onSuccess: (outcome) => {
          if (kind === 'cancel') {
            setFeedback(copy.canceled);
            return;
          }
          setFeedback(outcome?.delivered === false ? copy.deliveryFailed : copy.sent);
        },
      },
    );
  };
  const error = mutation.error?.message;
  const safeError =
    error && Object.values(copy.errors).some((message) => message === error)
      ? error
      : copy.errors.unexpected;
  const accessDenied =
    list.error instanceof ListRequestError && [401, 403].includes(list.error.status);
  const rowActions: readonly RowAction<InvitationRow>[] = [
    {
      type: 'item',
      id: 'resend',
      label: copy.resend,
      disabled: mutation.isPending,
      onSelect: (row) => mutate('resend', row),
    },
    {
      type: 'item',
      id: 'cancel',
      label: copy.cancel,
      disabled: mutation.isPending,
      destructive: true,
      confirm: {
        title: copy.cancelTitle,
        description: copy.cancelDescription,
        confirmLabel: copy.cancelButton,
        cancelLabel: copy.keepButton,
      },
      onSelect: (row) => mutate('cancel', row),
    },
  ];

  return (
    <Panel className="flex min-h-0 flex-1 flex-col p-0">
      <Content
        definition={invitationsListing}
        query={invitationsQuery}
        onQueryChange={() => {}}
        status={list.status}
        fill
      >
        <ContentHeader className="pt-5">
          <PanelHeading title={copy.pending} />
          {error ? (
            <p role="alert" className="text-sm text-destructive">
              {safeError}
            </p>
          ) : null}
          {feedback ? (
            <p role="status" className="text-sm">
              {feedback}
            </p>
          ) : null}
        </ContentHeader>
        <ContentBody>
          <DataList
            items={accessDenied ? [] : list.rows}
            getKey={(row) => row.id}
            estimateSize={56}
            label={copy.pending}
            status={list.status}
            hasMore={!accessDenied && list.hasMore}
            onEndReached={list.loadMore}
            onRetry={list.reload}
            messages={{ empty: copy.empty }}
            className="min-h-0 flex-1"
            rowClassName="px-5"
            rowActions={() => rowActions}
            rowActionsLabel={(row) => copy.actions.replace('{email}', () => row.email)}
            renderRow={(row) => (
              <div className="flex min-w-0 flex-1 flex-col justify-center gap-0.5">
                <p className="truncate text-sm">{row.email}</p>
                <p className="text-xs text-muted-foreground">
                  {row.expired
                    ? copy.expired
                    : copy.expires.replace(
                        '{date}',
                        formatters.date(new Date(row.expiresAt), 'medium', { timeZone: 'UTC' }),
                      )}
                </p>
              </div>
            )}
          />
        </ContentBody>
      </Content>
    </Panel>
  );
}
