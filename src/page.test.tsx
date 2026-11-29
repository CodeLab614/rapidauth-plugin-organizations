import { expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { getRequestLocale } from '@/lib/i18n/server';
import OrganizationsPage from './page';

vi.mock('@/lib/i18n/server', () => ({ getRequestLocale: vi.fn() }));
vi.mock('./actions/create-organization', () => ({
  createOrganizationAction: vi.fn(),
}));

it.each([
  ['en', 'Organizations', 'Organization name', 'Create organization'],
  ['es', 'Organizaciones', 'Nombre de la organización', 'Crear organización'],
] as const)('renders the organization creation form in %s', async (locale, title, name, submit) => {
  vi.mocked(getRequestLocale).mockResolvedValue(locale);
  const html = renderToStaticMarkup(await OrganizationsPage());
  expect(html).toContain('<h1');
  expect(html).toContain(`>${title}</h1>`);
  expect(html).toContain('<form');
  expect(html).toContain(name);
  expect(html).toContain(submit);
});
