import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import { InvitePersonForm } from './invite-person-form';

vi.mock('next/navigation', () => ({ useRouter: () => ({}) }));
vi.mock('@/hooks/use-action-mutation', () => ({ useActionMutation: () => ({}) }));
vi.mock('../actions/manage-invitation', () => ({ manageOrganizationInvitationAction: vi.fn() }));

it('labels the recipient email and the language choice', () => {
  const html = renderToStaticMarkup(
    <InvitePersonForm locale="es" organizationId="org" userId="viewer" />,
  );
  expect(html).toContain('Correo electrónico');
  expect(html).toContain('Idioma del correo para cuentas nuevas');
  expect(html).toContain('Enviar invitación');
});
