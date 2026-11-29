import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { DataListProps } from '@/components/data-list';
import { ListRequestError } from '@/helpers/lists/fetch-list-page';
import type { CursorQueryResult } from '@/hooks/use-cursor-query';
import { membersKey } from '../members/list-query';
import type { ManagedMemberRow } from '../members/types';
import { organizationMessages } from '../messages';
import { membershipsQueryKey } from '../workspaces/memberships-query';
import { OrganizationMembersList } from './organization-members-list';

const { captureList, mutate, refresh, reload, useActionMutation, useCursorQuery } = vi.hoisted(
  () => ({
    captureList: vi.fn<(props: DataListProps<ManagedMemberRow>) => void>(),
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
vi.mock('@/components/data-list', () => ({
  DataList: (props: DataListProps<ManagedMemberRow>) => {
    captureList(props);
    return props.items.map((row, index) => (
      <div key={props.getKey(row)}>{props.renderRow(row, index)}</div>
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
    useActionMutation.mockReturnValue({ mutate, isPending: false, error: null });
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

    expect(getListProps().label).toBe(copy.members.title);
    expect(html).toContain(member.email);
    expect(html).toContain(copy.workspace.roles.member);
    expect(html).toContain(copy.members.suspended);
    expect(getListProps().getKey(member)).toBe(member.id);
    expect(getListProps().rowActionsLabel?.(member)).toBe(
      copy.members.actions.replace('{name}', member.name),
    );
  });

  it.each([401, 403])('hides all cached rows and paging after a %s response', (status) => {
    useCursorQuery.mockReturnValue({
      ...useCursorQuery(),
      status: 'error',
      error: new ListRequestError(status),
    });

    expect(renderList()).not.toContain(member.email);
    expect(getListProps().items).toEqual([]);
    expect(getListProps().hasMore).toBe(false);
    expect(getListProps().onRetry).toBe(reload);
  });

  it('offers the destination role and confirmation for changes to access or ownership', () => {
    renderList();

    const actions = getActions(member);
    expect(actions.map((action) => action.label)).toContain(copy.members.promote);
    expect(actions.map((action) => action.label)).not.toContain(copy.members.demote);
    for (const kind of ['suspend', 'remove', 'transfer'] as const) {
      expect(actions.find((action) => action.id === kind)?.confirm).toMatchObject({
        title: copy.members.confirms[kind].title,
        description: copy.members.confirms[kind].description.replace('{name}', member.name),
      });
    }
    expect(getActions({ ...member, role: 'admin' }).map((action) => action.label)).toContain(
      copy.members.demote,
    );
    expect(getActions({ ...member, suspended: true }).map((action) => action.id)).toContain(
      'restore',
    );
    expect(getActions({ ...member, userId: 'viewer' })).toEqual([]);
  });

  it('leaves an administrator without actions on an owner row', () => {
    renderList('admin');

    expect(getActions({ ...member, role: 'owner' })).toEqual([]);
  });

  it('sends the correct role command and reloads the list and page after a denial', () => {
    renderList();

    getActions(member)
      .find((action) => action.id === 'changeRole')
      ?.onSelect(member);
    expect(mutate).toHaveBeenCalledWith(
      { kind: 'changeRole', organizationId: 'org', memberId: member.id, role: 'admin' },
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
