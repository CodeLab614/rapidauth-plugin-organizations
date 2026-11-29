import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, expect, it, vi } from 'vitest';
import MembersDashboardPage from './members-dashboard-page';

const mocks = vi.hoisted(() => ({
  session: vi.fn(),
  access: vi.fn(),
  leave: vi.fn(),
  prefetch: vi.fn(),
}));
vi.mock('@/lib/auth', () => ({ getSession: mocks.session }));
vi.mock('@/lib/i18n/server', () => ({ getRequestLocale: async () => 'es' }));
vi.mock('@/lib/lists/prefetch-list-state', () => ({ prefetchListState: mocks.prefetch }));
vi.mock('./members/access', () => ({
  readMemberAccess: mocks.access,
  canLeaveOrganization: mocks.leave,
}));
vi.mock('./members/read-page', () => ({ readMembersPage: vi.fn() }));
vi.mock('./components/leave-organization-button', () => ({
  LeaveOrganizationButton: () => <button type="button">Leave</button>,
}));
vi.mock('./components/organization-members-list', () => ({
  OrganizationMembersList: () => <ul />,
}));

const params = Promise.resolve({ organizationId: 'org' });
beforeEach(() => {
  vi.resetAllMocks();
  mocks.session.mockResolvedValue({ user: { id: 'viewer', name: 'Viewer' } });
});

it('hides the directory from unrelated viewers and offers only exit to basic members', async () => {
  const denied = renderToStaticMarkup(await MembersDashboardPage({ params }));
  expect(denied).toContain('role="alert"');
  expect(denied).not.toContain('Leave');
  mocks.access.mockResolvedValue({ id: 'org', name: 'Estudio', role: 'member' });
  const basic = renderToStaticMarkup(await MembersDashboardPage({ params }));
  expect(basic).toContain('Leave');
  expect(basic).not.toContain('<ul');
  expect(mocks.prefetch).not.toHaveBeenCalled();
});

it('hydrates the directory under the exact organization and manager key', async () => {
  mocks.access.mockResolvedValue({ id: 'org', name: 'Estudio', role: 'owner' });
  const page = await MembersDashboardPage({ params });
  const html = renderToStaticMarkup(
    <QueryClientProvider client={new QueryClient()}>{page}</QueryClientProvider>,
  );
  expect(html).toContain('Estudio');
  expect(html).toContain('<ul');
  expect(mocks.prefetch).toHaveBeenCalledWith(
    expect.objectContaining({
      page: expect.objectContaining({ queryKey: ['organizations', 'members', 'viewer', 'org'] }),
    }),
  );
});
