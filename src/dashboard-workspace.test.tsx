import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, expect, it, vi } from 'vitest';
import resolveDashboardWorkspace from './dashboard-workspace';

const read = vi.hoisted(() => vi.fn());

vi.mock('./workspaces/read-selection', () => ({ readWorkspaceSelection: read }));
vi.mock('./workspaces/read-workspace', () => ({}));
vi.mock('./components/workspace-switcher', () => ({
  WorkspaceSwitcher: ({ unavailable }: { unavailable: boolean }) => (
    <span data-unavailable={unavailable} />
  ),
}));

const viewer = { userId: 'user', sessionId: 'session', locale: 'es' } as const;
const organization = { id: 'org', name: 'Estudio', slug: 'estudio' };

beforeEach(() => vi.resetAllMocks());

it('keeps both the picker and navigation away from an ineligible account', async () => {
  read.mockResolvedValue({ eligible: false, active: null, unavailable: false });
  await expect(resolveDashboardWorkspace(viewer)).resolves.toBeNull();
  expect(read).toHaveBeenCalledWith('user', 'session');
});

it('shows the personal picker and reports that the saved selection disappeared', async () => {
  read.mockResolvedValue({ eligible: true, active: null, unavailable: true });
  const contribution = await resolveDashboardWorkspace(viewer);
  expect(contribution?.active).toBeNull();
  expect(renderToStaticMarkup(contribution?.picker)).toContain('data-unavailable="true"');
});

it.each([
  ['owner', ['Inicio', 'Miembros', 'Invitaciones', 'Ajustes']],
  ['admin', ['Inicio', 'Miembros', 'Invitaciones', 'Ajustes']],
  ['member', ['Inicio', 'Ajustes']],
] as const)('supplies only navigation allowed by the %s role', async (role, labels) => {
  read.mockResolvedValue({ eligible: true, active: { ...organization, role }, unavailable: false });
  const contribution = await resolveDashboardWorkspace(viewer);
  expect(contribution?.active?.homeHref).toBe('/dashboard/extensions/organizations');
  expect(contribution?.active?.navigation.map(({ title }) => title)).toEqual(labels);
  expect(contribution?.active?.navigation.at(-1)).toEqual({
    title: 'Ajustes',
    href: '/dashboard/extensions/organizations/settings/org',
    icon: 'settings',
  });
});
