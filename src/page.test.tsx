import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, expect, it, vi } from 'vitest';
import OrganizationsPage from './page';

const mocks = vi.hoisted(() => ({
  session: vi.fn(),
  selection: vi.fn(),
  overview: vi.fn(),
  redirect: vi.fn(),
}));

vi.mock('@/lib/auth', () => ({ getSession: mocks.session }));
vi.mock('@/lib/prisma', () => ({ prisma: {} }));
vi.mock('next/navigation', () => ({ redirect: mocks.redirect }));
vi.mock('@/lib/i18n/server', () => ({ getRequestLocale: async () => 'en' }));
vi.mock('./workspaces/read-selection', () => ({ readWorkspaceSelection: mocks.selection }));
vi.mock('./workspaces/read-overview', () => ({ readOrganizationOverview: mocks.overview }));
vi.mock('@/components/bar-breakdown', () => ({ BarBreakdown: () => <div /> }));

const viewer = { session: { id: 'session' }, user: { id: 'user' } };
const organization = { id: 'org', role: 'owner', name: 'Test Studio', slug: 'test-studio' };

beforeEach(() => {
  vi.resetAllMocks();
  mocks.session.mockResolvedValue(viewer);
  mocks.redirect.mockImplementation(() => {
    throw new Error('Redirect');
  });
});

it('redirects guests and sessions with no verified organization', async () => {
  mocks.session.mockResolvedValueOnce(null);
  await expect(OrganizationsPage()).rejects.toThrow('Redirect');
  expect(mocks.redirect).toHaveBeenLastCalledWith('/auth/login');
  expect(mocks.selection).not.toHaveBeenCalled();

  mocks.selection.mockResolvedValue({ eligible: true, active: null, unavailable: true });
  await expect(OrganizationsPage()).rejects.toThrow('Redirect');
  expect(mocks.redirect).toHaveBeenLastCalledWith('/dashboard');
  expect(mocks.selection).toHaveBeenCalledWith('user', 'session');
  expect(mocks.overview).not.toHaveBeenCalled();
});

it('shows settings without reading management counts for a basic member', async () => {
  mocks.selection.mockResolvedValue({ active: { ...organization, role: 'member' } });
  const html = renderToStaticMarkup(await OrganizationsPage());
  expect(html).toContain('Test Studio');
  expect(html).toContain('/dashboard/extensions/organizations/settings/org');
  expect(html).not.toContain('/dashboard/extensions/organizations/members/org');
  expect(html).not.toContain('/dashboard/extensions/organizations/invitations/org');
  expect(mocks.overview).not.toHaveBeenCalled();
});

it('shows the authorized overview and actions for the active organization', async () => {
  mocks.selection.mockResolvedValue({ active: organization });
  mocks.overview.mockResolvedValue({
    roles: { owner: 1, admin: 1, member: 2 },
    pending: 1,
    suspended: 0,
    recentMembers: [],
  });
  const html = renderToStaticMarkup(await OrganizationsPage());
  expect(html).toContain('/dashboard/extensions/organizations/members/org');
  expect(html).toContain('/dashboard/extensions/organizations/invitations/org');
  expect(html).toContain('Active members');
  expect(html).toContain('Team by role');
  expect(mocks.overview).toHaveBeenCalledWith('org', 'user');
});
