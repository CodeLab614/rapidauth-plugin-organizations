import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import SettingsLoading from './settings-loading';

vi.mock('@/lib/i18n/server', () => ({ getRequestLocale: async () => 'es' }));

it('announces the settings loading state and reserves room for both panels', async () => {
  const html = renderToStaticMarkup(await SettingsLoading());
  expect(html).toContain('aria-label="Cargando ajustes…"');
  expect(html).toContain('aria-busy="true"');
  expect(html.match(/<section/g)).toHaveLength(2);
  expect(html).toContain('data-piece="field"');
});
