import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, expect, it, vi } from 'vitest';
import MembersDashboardPage from './members-dashboard-page';

const mocks = vi.hoisted(() => ({
  session: vi.fn(),
  access: vi.fn(),
  prefetch: vi.fn(),
}));
vi.mock('@/lib/auth', () => ({ getSession: mocks.session }));
vi.mock('@/lib/i18n/server', () => ({ getRequestLocale: async () => 'es' }));
vi.mock('@/lib/lists/prefetch-list-state', () => ({ prefetchListState: mocks.prefetch }));
vi.mock('./members/access', () => ({
  readMemberAccess: mocks.access,
}));
vi.mock('./members/read-page', () => ({ readMembersPage: vi.fn() }));
vi.mock('./components/organization-members-list', () => ({
  OrganizationMembersList: () => <ul />,
}));

const searchParams = Promise.resolve({
  q: ' Ada ',
  role: 'owner,admin',
  status: 'active',
  sort: 'joined:desc',
});
const params = Promise.resolve({ organizationId: 'org' });
beforeEach(() => {
  vi.resetAllMocks();
  mocks.session.mockResolvedValue({ user: { id: 'viewer', name: 'Viewer' } });
});

it('hides the directory from unrelated viewers and redirects basic members to their membership settings', async () => {
  const denied = renderToStaticMarkup(await MembersDashboardPage({ params, searchParams }));
  expect(denied).toContain('role="alert"');
  expect(denied).not.toContain('<ul');
  mocks.access.mockResolvedValue({ id: 'org', name: 'Estudio', role: 'member' });
  await expect(MembersDashboardPage({ params, searchParams })).rejects.toMatchObject({
    digest: expect.stringContaining('/dashboard/extensions/organizations/settings/org'),
  });
  expect(mocks.prefetch).not.toHaveBeenCalled();
});

it('hydrates the directory under the exact organization and manager key', async () => {
  mocks.access.mockResolvedValue({ id: 'org', name: 'Estudio', role: 'owner' });
  const page = await MembersDashboardPage({ params, searchParams });
  const html = renderToStaticMarkup(
    <QueryClientProvider client={new QueryClient()}>{page}</QueryClientProvider>,
  );
  expect(html).toContain('Estudio');
  expect(html).toContain('<ul');
  expect(html).toContain('/dashboard/extensions/organizations/invitations/org');
  expect(mocks.prefetch).toHaveBeenCalledWith(
    expect.objectContaining({
      query: { q: 'Ada', role: 'owner,admin', status: 'active', sort: 'joined:desc' },
      page: expect.objectContaining({
        queryKey: [
          'organizations',
          'members',
          'viewer',
          'org',
          'q=Ada&role=owner%2Cadmin&status=active&sort=joined%3Adesc',
        ],
      }),
    }),
  );
});
