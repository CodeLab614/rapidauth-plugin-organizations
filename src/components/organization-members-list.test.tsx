import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { DataTableProps } from '@/components/data-table';
import { ListRequestError } from '@/helpers/lists/fetch-list-page';
import type { CursorQueryResult } from '@/hooks/use-cursor-query';
import { membersKey, membersQuery } from '../members/list-query';
import type { ManagedMemberRow } from '../members/types';
import { organizationMessages } from '../messages';
import { membershipsQueryKey } from '../workspaces/memberships-query';
import { OrganizationMembersList } from './organization-members-list';

const { captureList, mutate, refresh, reload, useActionMutation, useCursorQuery } = vi.hoisted(
  () => ({
    captureList: vi.fn<(props: DataTableProps<ManagedMemberRow>) => void>(),
    mutate: vi.fn(),
    refresh: vi.fn(),
    reload: vi.fn(),
    useActionMutation: vi.fn(),
    useCursorQuery: vi.fn<() => CursorQueryResult<ManagedMemberRow>>(),
  }),
);

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh }) }));
vi.mock('@/hooks/use-action-mutation', () => ({ useActionMutation }));
vi.mock('@/hooks/use-cursor-query', () => ({ useCursorQuery }));
vi.mock('@/hooks/use-list-query', () => ({
  useListQuery: () => ({ query: membersQuery, onQueryChange: vi.fn(), filtered: false }),
}));
vi.mock('@/components/data-table', () => ({
  DataTable: (props: DataTableProps<ManagedMemberRow>) => {
    captureList(props);
    return props.rows.map((row) => (
      <div key={props.getKey(row)}>
        {props.columns.map((col) => (
          <span key={col.id}>{col.cell(row)}</span>
        ))}
      </div>
    ));
  },
}));
vi.mock('../actions/manage-member', () => ({ manageOrganizationMemberAction: vi.fn() }));

const member: ManagedMemberRow = {
  id: 'member-record',
  userId: 'target',
  name: 'Ada Lind',
  email: 'ada@example.com',
  role: 'member',
  suspended: false,
  joinedAt: '2026-11-01T10:00:00.000Z',
  eligibleOwner: true,
};
const copy = organizationMessages.es;

function renderList(viewerRole: 'owner' | 'admin' = 'owner') {
  return renderToStaticMarkup(
    <OrganizationMembersList
      locale="es"
      organizationId="org"
      userId="viewer"
      viewerRole={viewerRole}
    />,
  );
}

function getListProps() {
  return captureList.mock.lastCall![0];
}

function getActions(row: ManagedMemberRow) {
  return (
    getListProps()
      .rowActions?.(row)
      .filter((action) => action.type === 'item') ?? []
  );
}

describe('OrganizationMembersList', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useActionMutation.mockReturnValue({ mutate, isPending: false, error: null, reset: vi.fn() });
    useCursorQuery.mockReturnValue({
      rows: [member, { ...member, id: 'suspended-record', userId: 'another', suspended: true }],
      status: 'idle',
      hasMore: true,
      loadMore: vi.fn(),
      reload,
      error: null,
    });
  });

  it('renders names, localized roles and suspension status with stable row keys', () => {
    const html = renderList();

    expect(getListProps().selectable).toBe(true);
    expect(getListProps().columns.find((column) => column.id === 'joined')?.sort).toBe('joined');
    expect(html).toMatch(/data-slot="filter"[^>]*><button[^>]*aria-label="[^"]+ Rol"/);
    expect(html).toMatch(/data-slot="filter"[^>]*><button[^>]*aria-label="[^"]+ Estado"/);
    expect(html).toContain(member.email);
    expect(html).toContain(copy.members.search);
    expect(html).toContain(copy.members.active);
    expect(html).toContain(`dateTime="${member.joinedAt}"`);
    expect(html).toContain(copy.workspace.roles.member);
    expect(html).toContain(copy.members.suspended);
    expect(getListProps().getKey(member)).toBe(member.id);
    expect(getListProps().messages?.selectRow?.(member)).toBe(
      copy.members.bulk.selectRow.replace('{name}', member.name),
    );
  });

  it.each([401, 403])('hides all cached rows and paging after a %s response', (status) => {
    useCursorQuery.mockReturnValue({
      ...useCursorQuery(),
      status: 'error',
      error: new ListRequestError(status),
    });

    expect(renderList()).not.toContain(member.email);
    expect(getListProps().rows).toEqual([]);
    expect(getListProps().hasMore).toBe(false);
    expect(getListProps().onRetry).toBe(reload);
  });

  it('opens role selection through one action and confirms changes to access or ownership', () => {
    renderList();

    const actions = getActions(member);
    expect(actions.filter(({ id }) => id === 'changeRole').map(({ label }) => label)).toEqual([
      'Asignar rol',
    ]);
    for (const kind of ['suspend', 'remove', 'transfer'] as const) {
      expect(actions.find((action) => action.id === kind)?.confirm).toMatchObject({
        title: copy.members.confirms[kind].title,
        description: copy.members.confirms[kind].description.replace('{name}', member.name),
      });
    }
    expect(
      getActions({ ...member, role: 'admin' }).find(({ id }) => id === 'changeRole')?.label,
    ).toBe('Asignar rol');
    expect(getActions({ ...member, suspended: true }).map((action) => action.id)).toContain(
      'restore',
    );
    expect(getActions({ ...member, userId: 'viewer' })).toEqual([]);
  });

  it('leaves an administrator without actions on an owner row', () => {
    renderList('admin');

    expect(getActions({ ...member, role: 'owner' })).toEqual([]);
    expect(getListProps().isRowSelectable?.({ ...member, role: 'owner' })).toBe(false);
    expect(getListProps().isRowSelectable?.({ ...member, role: 'admin' })).toBe(false);
    expect(getListProps().isRowSelectable?.({ ...member, userId: 'viewer' })).toBe(false);
    expect(getListProps().isRowSelectable?.(member)).toBe(true);
  });

  it('declares the four bulk operations for the shared toolbar', () => {
    renderList();
    const [actions] = getListProps().bulkActions ?? [];
    expect(actions.label).toBe(copy.members.bulk.actions);
    expect(actions.items?.map(({ id }) => id)).toEqual([
      'changeRole',
      'suspend',
      'restore',
      'remove',
    ]);
  });

  it('waits for a role choice and reloads the list after a denied access change', () => {
    renderList();

    getActions(member)
      .find(({ id }) => id === 'changeRole')
      ?.onSelect(member);
    expect(mutate).not.toHaveBeenCalled();

    getActions(member)
      .find(({ id }) => id === 'suspend')
      ?.onSelect(member);
    expect(mutate).toHaveBeenCalledWith(
      { kind: 'suspend', organizationId: 'org', memberId: member.id },
      expect.any(Object),
    );
    const options = useActionMutation.mock.lastCall![1];
    expect(options.invalidates()).toEqual([
      membersKey('viewer', 'org'),
      membershipsQueryKey('viewer'),
    ]);
    expect(options.refresh).toBe(true);

    mutate.mock.lastCall![1].onError(new Error(copy.members.errors.forbidden));
    expect(reload).toHaveBeenCalledOnce();
    expect(refresh).toHaveBeenCalledOnce();
  });
});
