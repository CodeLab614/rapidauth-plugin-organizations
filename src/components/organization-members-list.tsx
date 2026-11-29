'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Content, ContentBody, ContentHeader } from '@/components/content';
import { DataList } from '@/components/data-list';
import type { RowAction } from '@/components/data-table';
import { Panel } from '@/components/panel';
import { StatusBadge } from '@/components/status-badge';
import { ListRequestError } from '@/helpers/lists/fetch-list-page';
import { useActionMutation } from '@/hooks/use-action-mutation';
import { useCursorQuery } from '@/hooks/use-cursor-query';
import type { Locale } from '@/lib/i18n/locale';
import { manageOrganizationMemberAction } from '../actions/manage-member';
import {
  membersKey,
  membersListing,
  membersQuery,
  membersQueryOptions,
} from '../members/list-query';
import { memberCapabilities } from '../members/policy';
import type { ManagedMemberRow } from '../members/types';
import { organizationMessages } from '../messages';
import { membershipsQueryKey } from '../workspaces/memberships-query';

// The directory belongs to the viewer's current membership in this organization.
interface OrganizationMembersListProps {
  locale: Locale;
  userId: string;
  organizationId: string;
  viewerRole: 'owner' | 'admin';
}

// Menu order for membership changes that do not take a role argument.
const MEMBER_OPERATIONS = ['suspend', 'restore', 'remove', 'transfer'] as const;

// A role change must carry the destination role.
type MemberChange =
  { kind: 'changeRole'; role: 'admin' | 'member' } | { kind: (typeof MEMBER_OPERATIONS)[number] };

/** Shows the cursor-backed member directory and the actions allowed on each membership. */
export function OrganizationMembersList({
  locale,
  userId,
  organizationId,
  viewerRole,
}: OrganizationMembersListProps) {
  const { members: copy, workspace } = organizationMessages[locale];
  const router = useRouter();
  const [feedback, setFeedback] = useState<string | null>(null);
  const list = useCursorQuery(membersQueryOptions(userId, organizationId), ({ rows }) => rows);
  const mutation = useActionMutation(manageOrganizationMemberAction, {
    invalidates: () => [membersKey(userId, organizationId), membershipsQueryKey(userId)],
    refresh: true,
  });

  const mutate = (change: MemberChange, row: ManagedMemberRow) => {
    setFeedback(null);
    mutation.mutate(
      { ...change, organizationId, memberId: row.id },
      {
        onSuccess: () => setFeedback(copy.completed),
        onError: () => {
          list.reload();
          router.refresh();
        },
      },
    );
  };
  const error = mutation.error?.message;
  const safeError = Object.values(copy.errors).some((message) => message === error)
    ? error
    : copy.errors.unexpected;
  const accessDenied =
    list.error instanceof ListRequestError &&
    (list.error.status === 401 || list.error.status === 403);

  const rowActions = (row: ManagedMemberRow): readonly RowAction<ManagedMemberRow>[] => {
    const allowed = memberCapabilities(viewerRole, row, row.userId === userId);
    const actions: RowAction<ManagedMemberRow>[] = [];

    if (allowed.changeRole) {
      const role = row.role === 'admin' ? 'member' : 'admin';
      actions.push({
        type: 'item',
        id: 'changeRole',
        label: role === 'admin' ? copy.promote : copy.demote,
        disabled: mutation.isPending,
        onSelect: (target) => mutate({ kind: 'changeRole', role }, target),
      });
    }

    for (const kind of MEMBER_OPERATIONS.filter((operation) => allowed[operation])) {
      const confirmation = kind === 'restore' ? undefined : copy.confirms[kind];
      actions.push({
        type: 'item',
        id: kind,
        label: copy[kind],
        disabled: mutation.isPending,
        destructive: kind === 'suspend' || kind === 'remove',
        confirm: confirmation && {
          title: confirmation.title,
          description: confirmation.description.replace('{name}', () => row.name || row.email),
          confirmLabel: copy[kind],
          cancelLabel: copy.cancel,
        },
        onSelect: (target) => mutate({ kind }, target),
      });
    }

    return actions;
  };

  return (
    <Panel className="flex min-h-0 flex-1 flex-col p-0">
      <Content
        definition={membersListing}
        query={membersQuery}
        onQueryChange={() => {}}
        status={list.status}
        fill
      >
        {error || feedback ? (
          <ContentHeader>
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
        ) : null}
        <ContentBody>
          <DataList
            key={accessDenied ? 'access-denied' : organizationId}
            items={accessDenied ? [] : list.rows}
            getKey={(row) => row.id}
            estimateSize={56}
            label={copy.title}
            status={list.status}
            hasMore={!accessDenied && list.hasMore}
            onEndReached={list.loadMore}
            onRetry={list.reload}
            messages={{ empty: copy.empty }}
            className="min-h-0 flex-1"
            rowClassName="px-5"
            rowActions={rowActions}
            rowActionsLabel={(row) => copy.actions.replace('{name}', () => row.name || row.email)}
            renderRow={(row) => (
              <div className="flex min-h-14 items-center justify-between gap-3 py-2">
                <div className="min-w-0">
                  <p className="truncate text-sm">{row.name || row.email}</p>
                  {row.name ? (
                    <p className="truncate text-xs text-muted-foreground">{row.email}</p>
                  ) : null}
                </div>
                <div className="flex shrink-0 flex-wrap justify-end gap-2 max-sm:max-w-[55%]">
                  <StatusBadge
                    variant="pill"
                    tone={row.role === 'member' ? 'neutral' : 'info'}
                    label={workspace.roles[row.role]}
                  />
                  {row.suspended ? (
                    <StatusBadge variant="pill" tone="warning" label={copy.suspended} />
                  ) : null}
                </div>
              </div>
            )}
          />
        </ContentBody>
      </Content>
    </Panel>
  );
}
