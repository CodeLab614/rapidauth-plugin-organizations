import type { ReactNode } from 'react';
import type * as SharedDialog from '@/components/ui/dialog';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import type { ManagedMemberRow } from '../members/types';
import { AssignMemberRoleDialog } from './assign-member-role-dialog';

vi.mock('@/components/ui/dialog', async (load) => {
  const dialog = await load<typeof SharedDialog>();
  return {
    ...dialog,
    Dialog: ({ children }: { children: ReactNode }) => <div role="dialog">{children}</div>,
    DialogContent: ({ children }: { children: ReactNode }) => <div>{children}</div>,
    DialogDescription: ({ children }: { children: ReactNode }) => <p>{children}</p>,
    DialogTitle: ({ children }: { children: ReactNode }) => <h2>{children}</h2>,
  };
});

vi.mock('@/components/ui/select', () => ({
  Select: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  SelectContent: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  SelectTrigger: ({ children, id }: { children: ReactNode; id?: string }) => (
    <button id={id} type="button">
      {children}
    </button>
  ),
  SelectValue: ({ placeholder }: { placeholder: string }) => <span>{placeholder}</span>,
  SelectItem: ({
    children,
    disabled,
    value,
  }: {
    children: ReactNode;
    disabled: boolean;
    value: string;
  }) => (
    <button type="button" disabled={disabled} data-role={value}>
      {children}
    </button>
  ),
}));

const member: ManagedMemberRow = {
  id: 'one',
  userId: 'user-one',
  name: 'Ana Reyes',
  email: 'ana@example.test',
  role: 'member',
  joinedAt: '2026-11-29T00:00:00.000Z',
  suspended: false,
  eligibleOwner: true,
};

it('shows only assignable roles in the dialog and disables the current role for a single member', () => {
  const html = renderToStaticMarkup(
    <AssignMemberRoleDialog
      locale="es"
      targets={[member]}
      isPending={false}
      onCancel={vi.fn()}
      onRestoreFocus={vi.fn()}
      onSubmit={vi.fn()}
    />,
  );
  expect(html).toContain('Elige un nuevo rol para Ana Reyes.');
  expect(html).toMatch(/disabled="" data-role="member">Miembro/);
  expect(html).toContain('data-role="admin">Administrador');
  expect(html).not.toContain('Propietario');
  expect(html).toMatch(/disabled=""[^>]*>Asignar rol</);
});

it('lets a mixed selection choose either role and shows the count in English', () => {
  const html = renderToStaticMarkup(
    <AssignMemberRoleDialog
      locale="en"
      targets={[member, { ...member, id: 'two', role: 'admin' }]}
      isPending={false}
      onCancel={vi.fn()}
      onRestoreFocus={vi.fn()}
      onSubmit={vi.fn()}
    />,
  );
  expect(html).toContain('Choose a role for the 2 selected members.');
  expect(html).not.toMatch(/disabled="" data-role=/);
});
