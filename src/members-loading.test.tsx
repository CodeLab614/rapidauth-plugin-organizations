import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import MembersLoading from './members-loading';

vi.mock('@/lib/i18n/server', () => ({ getRequestLocale: async () => 'es' }));

it('announces a loading directory and shows the shared row placeholders', async () => {
  const html = renderToStaticMarkup(await MembersLoading());
  expect(html).toContain('aria-label="Cargando miembros…"');
  expect(html).toContain('aria-busy="true"');
  expect(html).toContain('data-slot="skeleton"');
});
