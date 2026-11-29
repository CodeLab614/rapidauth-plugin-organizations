import { render } from 'react-email';
import { expect, it } from 'vitest';
import { OrganizationInvitationEmail } from './invitation-email';

it.each([
  ['en', 'Open invitation', 'expires in 7 days'],
  ['es', 'Abrir invitación', 'vence en 7 días'],
] as const)(
  'renders the %s invitation for a new or existing recipient',
  async (locale, action, expiry) => {
    const href = 'https://example.test/extensions/organizations/invitation?id=abc';
    const html = await render(
      <OrganizationInvitationEmail
        invitation={{
          locale,
          id: 'abc',
          organization: 'Studio & Team',
          email: 'user@example.test',
        }}
        href={href}
      />,
    );
    expect(html).toContain(action);
    expect(html).toContain(expiry);
    expect(html).toContain('Studio &amp; Team');
    expect(html).toContain(href);
  },
);
