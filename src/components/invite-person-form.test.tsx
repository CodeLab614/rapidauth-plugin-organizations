import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import type * as SharedDialog from '@/components/ui/dialog';
import { InvitePersonDialog } from './invite-person-form';

vi.mock('@/hooks/use-action-mutation', () => ({ useActionMutation: () => ({}) }));
vi.mock('../actions/manage-invitation', () => ({ manageOrganizationInvitationAction: vi.fn() }));
vi.mock('@/components/ui/dialog', async (load) => ({
  ...(await load<typeof SharedDialog>()),
  DialogContent: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

it('labels the recipient email and the language choice', () => {
  const html = renderToStaticMarkup(
    <InvitePersonDialog locale="es" organizationId="org" userId="viewer" />,
  );
  expect(html).toContain('Invitar a alguien');
  expect(html).toContain('Correo electrónico');
  expect(html).toContain('data-slot="input-group"');
  expect(html).toContain('Idioma del correo para cuentas nuevas');
  expect(html).toContain('Enviar invitación');
});
