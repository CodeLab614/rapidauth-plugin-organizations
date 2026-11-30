'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowRightLeft,
  Ban,
  ListChecks,
  Shield,
  UserRoundCheck,
  UserRoundMinus,
} from 'lucide-react';
import {
  Content,
  ContentBody,
  ContentHeader,
  ContentReset,
  ContentRow,
} from '@/components/content';
import { ConfirmDialog } from '@/components/dashboard/confirm-dialog';
import {
  DataTable,
  type BulkAction,
  type DataTableColumn,
  type RowAction,
} from '@/components/data-table';
import { Filter, Filters } from '@/components/filters';
import { getFormatters } from '@/components/formatters';
import { Panel } from '@/components/panel';
import { Search } from '@/components/search';
import { StatusBadge } from '@/components/status-badge';
import { StatusNotice } from '@/components/status-notice';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { getInitials } from '@/helpers/get-initials';
import { ListRequestError } from '@/helpers/lists/fetch-list-page';
import { useActionMutation } from '@/hooks/use-action-mutation';
import { useCursorQuery } from '@/hooks/use-cursor-query';
import { useListQuery } from '@/hooks/use-list-query';
import type { Locale } from '@/lib/i18n/locale';
import { manageOrganizationMemberAction } from '../actions/manage-member';
import {
  membersKey,
  membersListing,
  membersQueryOptions,
  serializeMembersQuery,
} from '../members/list-query';
import { memberCapabilities } from '../members/policy';
import {
  MAX_BULK_MEMBERS,
  type BulkMemberCommand,
  type ChangeableMemberRole,
} from '../members/schema';
import type { ManagedMemberRow } from '../members/types';
import { organizationMessages } from '../messages';
import { membershipsQueryKey } from '../workspaces/memberships-query';
import { AssignMemberRoleDialog } from './assign-member-role-dialog';

// The directory belongs to the viewer's current membership in this organization.
interface OrganizationMembersListProps {
  locale: Locale;
  userId: string;
  organizationId: string;
  viewerRole: 'owner' | 'admin';
}

// Menu order for membership changes that do not take a role argument.
const MEMBER_OPERATIONS = ['suspend', 'restore', 'remove', 'transfer'] as const;

// Icons identify each membership operation in the shared row menu.
const MEMBER_OPERATION_ICONS = {
  suspend: Ban,
  restore: UserRoundCheck,
  remove: UserRoundMinus,
  transfer: ArrowRightLeft,
};

// Operations that apply the same access change to every selected membership.
const BULK_ACCESS_OPERATIONS = ['suspend', 'restore', 'remove'] as const;

// The dialog captures the exact membership selection that will be affected.
interface PendingBatch {
  command: Exclude<BulkMemberCommand, { kind: 'changeRole' }>;
  label: string;
}

/** Defines the standard directory cells and formats labels for the viewer's locale. */
function getMemberColumns(locale: Locale): DataTableColumn<ManagedMemberRow>[] {
  const { members: copy, workspace } = organizationMessages[locale];
  const format = getFormatters(locale);
  return [
    {
      id: 'person',
      header: copy.person,
      width: 'minmax(12rem, 1fr)',
      skeletonWidth: '65%',
      cell: (row) => {
        const name = row.name || row.email;
        return (
          <div className="flex min-w-0 items-center gap-3">
            <Avatar aria-hidden="true" className="size-9 shrink-0">
              <AvatarFallback>{getInitials(name)}</AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium" title={name}>
                {name}
              </p>
              {row.name ? (
                <p className="truncate text-xs text-muted-foreground" title={row.email}>
                  {row.email}
                </p>
              ) : null}
            </div>
          </div>
        );
      },
    },
    {
      id: 'role',
      header: copy.role,
      width: 'minmax(8.25rem, 0.4fr)',
      skeletonWidth: '55%',
      cell: (row) => (
        <StatusBadge
          variant="pill"
          tone={row.role === 'member' ? 'neutral' : 'info'}
          label={workspace.roles[row.role]}
        />
      ),
    },
    {
      id: 'status',
      header: copy.status,
      width: 'minmax(7.25rem, 0.32fr)',
      skeletonWidth: '45%',
      cell: (row) => (
        <StatusBadge
          variant="dot"
          tone={row.suspended ? 'warning' : 'success'}
          label={row.suspended ? copy.suspended : copy.active}
        />
      ),
    },
    {
      id: 'joined',
      header: copy.joinedColumn,
      sort: 'joined',
      width: 'minmax(8rem, 0.35fr)',
      skeletonWidth: '60%',
      cell: (row) => (
        <time dateTime={row.joinedAt} className="text-xs text-muted-foreground">
          {format.date(new Date(row.joinedAt), 'dayMonthYear', { timeZone: 'UTC' })}
        </time>
      ),
    },
  ];
}

/** Shows the cursor-backed member directory and the actions allowed on each membership. */
export function OrganizationMembersList({
  locale,
  userId,
  organizationId,
  viewerRole,
}: OrganizationMembersListProps) {
  const { members: copy, workspace } = organizationMessages[locale];
  const { bulk } = copy;
  const router = useRouter();
  const panelRef = useRef<HTMLElement>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const format = getFormatters(locale);
  const { query, onQueryChange, filtered } = useListQuery(membersListing);
  const list = useCursorQuery(
    membersQueryOptions(userId, organizationId, query),
    ({ rows }) => rows,
  );
  const selectionQuery = serializeMembersQuery(query);
  const [selection, setSelection] = useState<{ query: string; ids: string[] }>({
    query: selectionQuery,
    ids: [],
  });
  const [pendingBatch, setPendingBatch] = useState<PendingBatch | null>(null);
  const [roleTargets, setRoleTargets] = useState<readonly ManagedMemberRow[]>([]);
  // Reset selection when any control changes the result set, even on back navigation.
  if (selection.query !== selectionQuery) {
    setSelection({ query: selectionQuery, ids: [] });
  }
  const selectedIds = selection.query === selectionQuery ? selection.ids : [];
  const mutation = useActionMutation(manageOrganizationMemberAction, {
    invalidates: () => [membersKey(userId, organizationId), membershipsQueryKey(userId)],
    refresh: true,
  });

  const reload = () => {
    list.reload();
    router.refresh();
  };
  const mutate = (kind: (typeof MEMBER_OPERATIONS)[number], row: ManagedMemberRow) => {
    setFeedback(null);
    mutation.mutate(
      { kind, organizationId, memberId: row.id },
      {
        onSuccess: () => setFeedback(copy.completed),
        onError: () => {
          reload();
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

  const openRoleDialog = (targets: readonly ManagedMemberRow[]) => {
    mutation.reset();
    setFeedback(null);
    setRoleTargets(targets);
  };
  const restoreRoleFocus = () => {
    const id = roleTargets[0]?.id;
    const panel = panelRef.current;
    const checkedRow = id
      ? panel?.querySelector<HTMLButtonElement>(
          `#organization-members-row-${CSS.escape(id)} button[role="checkbox"]:enabled`,
        )
      : null;
    (checkedRow ?? panel?.querySelector<HTMLInputElement>('input[type="search"]'))?.focus();
  };

  const applyRole = async (role: ChangeableMemberRole) => {
    const [first] = roleTargets;
    if (!first) {
      return;
    }
    const kind = 'changeRole';
    const isBatch = roleTargets.length > 1;
    try {
      await mutation.mutateAsync(
        isBatch
          ? { kind, role, organizationId, memberIds: roleTargets.map((row) => row.id) }
          : { kind, role, organizationId, memberId: first.id },
      );
      setRoleTargets([]);
      if (isBatch) {
        setSelection({ query: selectionQuery, ids: [] });
      }
      setFeedback(isBatch ? bulk.completed : copy.completed);
    } catch {
      reload();
    }
  };

  const rowActions = (row: ManagedMemberRow): readonly RowAction<ManagedMemberRow>[] => {
    const allowed = memberCapabilities(viewerRole, row, row.userId === userId);
    const actions: RowAction<ManagedMemberRow>[] = [];

    if (allowed.changeRole) {
      actions.push({
        type: 'item',
        id: 'changeRole',
        icon: Shield,
        label: copy.assignRole.title,
        disabled: mutation.isPending,
        onSelect: (target) => openRoleDialog([target]),
      });
    }

    for (const kind of MEMBER_OPERATIONS.filter((operation) => allowed[operation])) {
      const confirmation = kind === 'restore' ? undefined : copy.confirms[kind];
      actions.push({
        type: 'item',
        id: kind,
        icon: MEMBER_OPERATION_ICONS[kind],
        label: copy[kind],
        disabled: mutation.isPending,
        destructive: kind === 'suspend' || kind === 'remove',
        confirm: confirmation && {
          title: confirmation.title,
          description: confirmation.description.replace('{name}', () => row.name || row.email),
          confirmLabel: copy[kind],
          cancelLabel: copy.cancel,
        },
        onSelect: (target) => mutate(kind, target),
      });
    }

    return actions;
  };

  const rows = accessDenied ? [] : list.rows;
  const capabilitiesFor = (row: ManagedMemberRow) =>
    memberCapabilities(viewerRole, row, row.userId === userId);
  const isSelectable = (row: ManagedMemberRow) => capabilitiesFor(row).remove;
  const selectedRows = rows.filter((row) => selectedIds.includes(row.id) && isSelectable(row));
  const exceedsLimit = selectedRows.length > MAX_BULK_MEMBERS;
  const bulkActions: BulkAction<ManagedMemberRow>[] = [
    {
      id: 'manage',
      label: bulk.actions,
      icon: ListChecks,
      disabled: mutation.isPending || exceedsLimit,
      items: [
        {
          id: 'changeRole',
          label: copy.assignRole.title,
          icon: Shield,
          disabled: !selectedRows.every((row) => capabilitiesFor(row).changeRole),
          onSelect: openRoleDialog,
        },
        ...BULK_ACCESS_OPERATIONS.map((kind) => ({
          id: kind,
          label: copy[kind],
          icon: MEMBER_OPERATION_ICONS[kind],
          disabled: !selectedRows.every((row) => capabilitiesFor(row)[kind]),
          onSelect: (targets: readonly ManagedMemberRow[]) =>
            setPendingBatch({
              label: copy[kind],
              command: { kind, organizationId, memberIds: targets.map((row) => row.id) },
            }),
        })),
      ],
    },
  ];
  const confirmBatch = async () => {
    if (!pendingBatch) {
      return;
    }
    setFeedback(null);
    try {
      await mutation.mutateAsync(pendingBatch.command);
      setSelection({ query: selectionQuery, ids: [] });
      setFeedback(bulk.completed);
    } catch {
      reload();
    }
  };

  return (
    <Panel ref={panelRef} className="flex min-h-0 min-w-0 flex-1 flex-col p-0 @container">
      <Content
        definition={membersListing}
        query={query}
        onQueryChange={onQueryChange}
        status={list.status}
        filtered={filtered}
        fill
      >
        <ContentHeader
          className="pt-5"
          title={copy.directory}
          summary={copy.directoryDescription}
          search={<Search placeholder={copy.search} ariaLabel={copy.search} />}
        >
          <ContentRow>
            <Filters>
              <Filter
                id="role"
                label={copy.role}
                options={{
                  owner: { label: workspace.roles.owner },
                  admin: { label: workspace.roles.admin },
                  member: { label: workspace.roles.member },
                }}
              />
              <Filter
                id="status"
                label={copy.status}
                options={{
                  active: { label: copy.active },
                  suspended: { label: copy.suspended },
                }}
              />
            </Filters>
            <ContentReset />
          </ContentRow>
          {error && roleTargets.length === 0 ? (
            <StatusNotice tone="error" title={safeError} />
          ) : null}
          {feedback ? <StatusNotice tone="success" title={feedback} /> : null}
          {exceedsLimit ? (
            <p role="status" className="text-sm text-muted-foreground">
              {bulk.limit.replace('{count}', format.number(MAX_BULK_MEMBERS, 'integer'))}
            </p>
          ) : null}
        </ContentHeader>
        <ContentBody>
          <DataTable
            rows={rows}
            columns={getMemberColumns(locale)}
            getKey={(row) => row.id}
            estimateSize={60}
            minWidth={600}
            hasMore={!accessDenied && list.hasMore}
            onEndReached={list.loadMore}
            onRetry={list.reload}
            messages={{
              empty: copy.empty,
              emptyFiltered: copy.emptyFiltered,
              selectRow: (row) => bulk.selectRow.replace('{name}', () => row.name || row.email),
              ...(accessDenied ? { error: copy.errors.forbidden } : {}),
            }}
            className="min-w-0 @max-[40rem]:[&_[role=toolbar]]:w-[calc(100cqw-1rem)] @max-[40rem]:[&_[data-bar-actions]]:min-w-0 @max-[40rem]:[&_[data-bar-actions]]:overflow-x-auto"
            rowProps={(row) => ({ id: `organization-members-row-${row.id}` })}
            rowActions={rowActions}
            selectable
            isRowSelectable={isSelectable}
            selectedIds={selectedIds}
            onSelectionChange={(ids) => setSelection({ query: selectionQuery, ids })}
            bulkActions={bulkActions}
          />
        </ContentBody>
      </Content>
      {roleTargets.length ? (
        <AssignMemberRoleDialog
          locale={locale}
          targets={roleTargets}
          isPending={mutation.isPending}
          error={error ? safeError : undefined}
          onCancel={() => setRoleTargets([])}
          onRestoreFocus={restoreRoleFocus}
          onSubmit={applyRole}
        />
      ) : null}
      {pendingBatch ? (
        <ConfirmDialog
          open
          onOpenChange={(open) => {
            if (!open) {
              setPendingBatch(null);
            }
          }}
          title={pendingBatch.label}
          description={bulk.confirm[pendingBatch.command.kind].replace(
            '{count}',
            format.number(pendingBatch.command.memberIds.length, 'integer'),
          )}
          tone={
            pendingBatch.command.kind === 'remove' || pendingBatch.command.kind === 'suspend'
              ? 'danger'
              : 'default'
          }
          confirmLabel={pendingBatch.label}
          cancelLabel={copy.cancel}
          loadingLabel={bulk.applying}
          onConfirm={confirmBatch}
        />
      ) : null}
    </Panel>
  );
}
