import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import OrganizationsPage from './page';

const mocks = vi.hoisted(() => ({
  session: vi.fn(),
  account: vi.fn(),
  membership: vi.fn(),
  locale: vi.fn(),
  read: vi.fn(),
  prefetch: vi.fn(),
  redirect: vi.fn(),
}));

vi.mock('@/lib/auth', () => ({ getSession: mocks.session }));
vi.mock('next/navigation', () => ({ redirect: mocks.redirect, useRouter: () => ({}) }));
vi.mock('@/lib/i18n/server', () => ({ getRequestLocale: mocks.locale }));
vi.mock('@/lib/lists/prefetch-list-state', () => ({ prefetchListState: mocks.prefetch }));
vi.mock('@/hooks/use-action-mutation', () => ({ useActionMutation: () => ({}) }));
vi.mock('./actions/create-organization', () => ({ createOrganizationAction: vi.fn() }));
vi.mock('./actions/workspace', () => ({ renameOrganizationAction: vi.fn() }));
vi.mock('./workspaces/read-workspace', () => ({
  readWorkspaceAccount: mocks.account,
  readOrganizationMembership: mocks.membership,
}));
vi.mock('./workspaces/read-memberships-page', () => ({ readMembershipsPage: mocks.read }));
vi.mock('./components/workspace-switcher', () => ({
  WorkspaceSwitcher: ({ resetSelection }: { resetSelection: boolean }) => (
    <span data-reset-selection={resetSelection} />
  ),
}));

const viewer = { session: { id: 'session' }, user: { id: 'user' } };
const organization = { id: 'org', role: 'owner', name: 'Test Studio', slug: 'test-studio' };

async function renderOrganizations() {
  return renderToStaticMarkup(
    <QueryClientProvider client={new QueryClient()}>
      {await OrganizationsPage()}
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.resetAllMocks();
  mocks.session.mockResolvedValue(viewer);
  mocks.account.mockResolvedValue({ activeOrganizationId: null });
  mocks.locale.mockResolvedValue('en');
});

it.each([
  ['en', 'Organizations', 'Organization name', 'Create organization', 'Personal workspace'],
  ['es', 'Organizaciones', 'Nombre de la organización', 'Crear organización', 'Espacio personal'],
] as const)(
  'renders the personal workspace and creation form in %s',
  async (locale, title, name, submit, personal) => {
    mocks.locale.mockResolvedValue(locale);
    const html = await renderOrganizations();
    expect(html).toContain(`>${title}</h1>`);
    expect(html).toContain(personal);
    expect(html).toContain('<form');
    expect(html).toContain(name);
    expect(html).toContain(submit);
    expect(mocks.prefetch).toHaveBeenCalledWith(
      expect.objectContaining({
        page: expect.objectContaining({ queryKey: ['organizations', 'memberships', 'user'] }),
      }),
    );
  },
);

it('falls back to personal space when the saved membership is gone', async () => {
  mocks.account.mockResolvedValue({ activeOrganizationId: 'foreign-org' });
  mocks.membership.mockResolvedValue(null);
  const html = await renderOrganizations();
  expect(html).toContain('Personal workspace');
  expect(html).not.toContain('Rename organization');
  expect(html).toContain('data-reset-selection="true"');
  expect(mocks.membership).toHaveBeenCalledWith('user', 'foreign-org');
});

it.each(['owner', 'admin', 'member'] as const)(
  'renders only the actions allowed for the %s role',
  async (role) => {
    mocks.account.mockResolvedValue({ activeOrganizationId: 'org' });
    mocks.membership.mockResolvedValue({ ...organization, role });
    const html = await renderOrganizations();
    expect(html).toContain('Test Studio');
    expect(html.includes('Rename organization')).toBe(role !== 'member');
    expect(html).not.toContain('Personal workspace');
  },
);

it('hides workspace data from inactive accounts and redirects requests without a session', async () => {
  mocks.account.mockResolvedValue(null);
  const html = await renderOrganizations();
  expect(html).toContain('Your account must be active');
  expect(html).not.toContain('<form');
  expect(mocks.prefetch).not.toHaveBeenCalled();

  mocks.session.mockResolvedValue(null);
  mocks.redirect.mockImplementation(() => {
    throw new Error('Redirect');
  });
  await expect(OrganizationsPage()).rejects.toThrow('Redirect');
  expect(mocks.redirect).toHaveBeenCalledWith('/auth/login');
});
