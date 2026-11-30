import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, expect, it, vi } from 'vitest';
import InvitationsDashboardPage from './invitations-dashboard-page';

const mocks = vi.hoisted(() => ({ session: vi.fn(), access: vi.fn(), prefetch: vi.fn() }));
vi.mock('@/lib/auth', () => ({ getSession: mocks.session }));
vi.mock('@/lib/i18n/server', () => ({ getRequestLocale: async () => 'es' }));
vi.mock('@/lib/lists/prefetch-list-state', () => ({ prefetchListState: mocks.prefetch }));
vi.mock('./invitations/access', () => ({ readInvitationAccess: mocks.access }));
vi.mock('./invitations/read-page', () => ({ readInvitationsPage: vi.fn() }));
vi.mock('./components/invite-person-form', () => ({
  InvitePersonDialog: () => <button type="button">Invitar a alguien</button>,
}));
vi.mock('./components/invitation-list', () => ({ InvitationList: () => null }));

const params = Promise.resolve({ organizationId: 'org' });
const searchParams = Promise.resolve({ q: 'ana', status: 'expired', sort: 'sent:desc' });
beforeEach(() => {
  vi.resetAllMocks();
  mocks.session.mockResolvedValue({ user: { id: 'viewer' } });
});

it('does not hydrate anything without permission in the requested organization', async () => {
  const html = renderToStaticMarkup(await InvitationsDashboardPage({ params, searchParams }));
  expect(html).toContain('No tienes permiso');
  expect(html).not.toContain('Invitar a alguien');
  expect(mocks.prefetch).not.toHaveBeenCalled();
});

it('hydrates the exact organization and viewer cache for permitted members', async () => {
  mocks.access.mockResolvedValue({ id: 'org', name: 'Estudio' });
  const page = await InvitationsDashboardPage({ params, searchParams });
  const html = renderToStaticMarkup(
    <QueryClientProvider client={new QueryClient()}>{page}</QueryClientProvider>,
  );
  expect(html).toContain('Estudio');
  expect(html).toContain('Invitar a alguien');
  expect(mocks.prefetch).toHaveBeenCalledWith(
    expect.objectContaining({
      query: { q: 'ana', status: 'expired', sort: 'sent:desc' },
      page: expect.objectContaining({
        queryKey: [
          'organizations',
          'invitations',
          'viewer',
          'org',
          'q=ana&status=expired&sort=sent%3Adesc',
        ],
      }),
    }),
  );
});
