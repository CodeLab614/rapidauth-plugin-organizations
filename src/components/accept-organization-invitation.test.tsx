import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import { AcceptOrganizationInvitation } from './accept-organization-invitation';

vi.mock('../actions/accept-invitation', () => ({ acceptOrganizationInvitationAction: vi.fn() }));

it.each([
  ['en', 'Accept invitation'],
  ['es', 'Aceptar invitación'],
] as const)('labels the explicit acceptance in %s', (locale, label) => {
  const html = renderToStaticMarkup(
    <AcceptOrganizationInvitation locale={locale} invitationId="invite" />,
  );
  expect(html).toContain(label);
});
