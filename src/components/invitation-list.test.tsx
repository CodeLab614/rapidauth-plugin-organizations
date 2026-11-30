import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import type { DataTableProps } from '@/components/data-table';
import { ListRequestError } from '@/helpers/lists/fetch-list-page';
import { invitationsQuery } from '../invitations/list-query';
import type { InvitationRow } from '../invitations/types';
import { InvitationList } from './invitation-list';

const { table, list } = vi.hoisted(() => ({
  table: vi.fn<(props: DataTableProps<InvitationRow>) => void>(),
  list: vi.fn(),
}));
vi.mock('next/navigation', () => ({ useRouter: () => ({}) }));
vi.mock('@/hooks/use-action-mutation', () => ({ useActionMutation: () => ({}) }));
vi.mock('@/hooks/use-cursor-query', () => ({ useCursorQuery: list }));
vi.mock('@/hooks/use-list-query', () => ({
  useListQuery: () => ({ query: invitationsQuery, onQueryChange: vi.fn(), filtered: false }),
}));
vi.mock('@/components/data-table', () => ({
  DataTable: (props: DataTableProps<InvitationRow>) => {
    table(props);
    return props.rows.map((row) => (
      <div key={row.id}>
        {props.columns.map((column) => (
          <div key={column.id}>{column.cell(row)}</div>
        ))}
      </div>
    ));
  },
}));
vi.mock('../actions/manage-invitation', () => ({ manageOrganizationInvitationAction: vi.fn() }));

const invitation: InvitationRow = {
  id: 'invitation',
  email: 'ana@example.test',
  expired: true,
  createdAt: '2026-11-20T00:00:00.000Z',
  expiresAt: '2026-11-27T00:00:00.000Z',
};

it('renders the shared filter and a dated, sortable table with detail rows', () => {
  list.mockReturnValue({ rows: [invitation], status: 'idle' });
  const html = renderToStaticMarkup(
    <InvitationList locale="es" organizationId="org" userId="viewer" />,
  );
  expect(html).toContain('Invitaciones pendientes');
  expect(html).toContain('Buscar por correo electrónico');
  expect(html).toContain('data-slot="filter"');
  expect(html).toContain('Vencida');
  expect(html).toContain(invitation.expiresAt);
  expect(table.mock.lastCall?.[0].columns.find(({ id }) => id === 'sent')?.sort).toBe('sent');
  expect(table.mock.lastCall?.[0].onRowClick).toBeTypeOf('function');
});

it('drops cached rows when access to the invitation endpoint is revoked', () => {
  list.mockReturnValue({
    rows: [invitation],
    status: 'error',
    error: new ListRequestError(403),
    hasMore: true,
  });
  const html = renderToStaticMarkup(
    <InvitationList locale="es" organizationId="org" userId="viewer" />,
  );
  expect(html).not.toContain(invitation.email);
  expect(table.mock.lastCall?.[0].hasMore).toBe(false);
});
