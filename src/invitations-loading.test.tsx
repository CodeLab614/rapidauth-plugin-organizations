import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import InvitationsLoading from './invitations-loading';

vi.mock('@/lib/i18n/server', () => ({ getRequestLocale: async () => 'es' }));

it('announces the invitation loading state and uses the list skeleton', async () => {
  const html = renderToStaticMarkup(await InvitationsLoading());
  expect(html).toContain('aria-label="Cargando invitaciones…"');
  expect(html).toContain('aria-busy="true"');
  expect(html).toContain('data-piece="filter"');
});
