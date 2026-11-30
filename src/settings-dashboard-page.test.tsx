import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, expect, it, vi } from 'vitest';
import OrganizationSettingsPage from './settings-dashboard-page';

const mocks = vi.hoisted(() => ({
  session: vi.fn(),
  access: vi.fn(),
  canLeave: vi.fn(),
  redirect: vi.fn(),
}));

vi.mock('@/lib/auth', () => ({ getSession: mocks.session }));
vi.mock('@/lib/i18n/server', () => ({ getRequestLocale: async () => 'es' }));
vi.mock('next/navigation', () => ({ redirect: mocks.redirect }));
vi.mock('./members/access', () => ({
  readMemberAccess: mocks.access,
  canLeaveOrganization: mocks.canLeave,
}));
vi.mock('./components/rename-organization-form', () => ({
  RenameOrganizationForm: () => <form data-rename />,
}));
vi.mock('./components/leave-organization-button', () => ({
  LeaveOrganizationButton: ({ canLeave }: { canLeave: boolean }) => (
    <button type="button" disabled={!canLeave}>
      Salir
    </button>
  ),
}));

const params = Promise.resolve({ organizationId: 'org' });
const viewer = { session: { id: 'session' }, user: { id: 'user' } };

beforeEach(() => {
  vi.resetAllMocks();
  mocks.session.mockResolvedValue(viewer);
  mocks.redirect.mockImplementation(() => {
    throw new Error('Redirect');
  });
});

it('requires a session and an active membership for a direct settings link', async () => {
  mocks.session.mockResolvedValueOnce(null);
  await expect(OrganizationSettingsPage({ params })).rejects.toThrow('Redirect');
  expect(mocks.redirect).toHaveBeenLastCalledWith('/auth/login');
  expect(mocks.access).not.toHaveBeenCalled();

  mocks.access.mockResolvedValue(null);
  await expect(OrganizationSettingsPage({ params })).rejects.toThrow('Redirect');
  expect(mocks.redirect).toHaveBeenLastCalledWith('/dashboard');
  expect(mocks.access).toHaveBeenCalledWith(viewer, 'org');
});

it.each([
  ['owner', 'Propietario'],
  ['admin', 'Administrador'],
  ['member', 'Miembro'],
] as const)('shows the settings allowed for a %s', async (role, label) => {
  mocks.access.mockResolvedValue({ id: 'org', name: 'Estudio', slug: 'estudio', role });
  mocks.canLeave.mockResolvedValue(role !== 'owner');
  const html = renderToStaticMarkup(await OrganizationSettingsPage({ params }));
  expect(html).toContain('Ajustes');
  expect(html).toContain('Datos de la organización');
  expect(html).toContain('Identificador de la organización');
  expect(html).toContain('>estudio</dd>');
  expect(html).toContain('Tu membresía');
  expect(html).toContain(label);
  expect(html.includes('data-rename')).toBe(role !== 'member');
  expect(html.includes('disabled=""')).toBe(role === 'owner');
  expect(mocks.canLeave).toHaveBeenCalledWith('org', role);
});
