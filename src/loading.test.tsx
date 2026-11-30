import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import Loading from './loading';

vi.mock('@/components/i18n', () => ({ useLocale: () => 'es' }));

it('announces the loading state and renders the approved overview skeleton', () => {
  const html = renderToStaticMarkup(<Loading />);
  expect(html).toContain('role="status"');
  expect(html).toContain('aria-label="Cargando organización…"');
  expect(html).toContain('aria-busy="true"');
  expect(html).toContain('data-slot="skeleton"');
});
