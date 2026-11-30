import { expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { WorkspaceSwitcher } from './workspace-switcher';

vi.mock('next/navigation', () => ({ useRouter: () => ({}) }));
vi.mock('@/hooks/use-cursor-query', () => ({
  useCursorQuery: () => ({ rows: [], status: 'idle' }),
}));
vi.mock('@/hooks/use-action-mutation', () => ({ useActionMutation: () => ({}) }));
vi.mock('@/components/ui/sidebar', () => ({
  useSidebar: () => ({ state: 'expanded', isMobile: false, setOpenMobile: vi.fn() }),
}));
vi.mock('../actions/workspace', () => ({
  changeWorkspaceAction: vi.fn(),
  resetUnavailableWorkspaceAction: vi.fn(),
}));
vi.mock('./create-organization-dialog', () => ({ CreateOrganizationDialog: () => null }));

it.each([
  ['en', 'Switch workspace'],
  ['es', 'Cambiar de espacio'],
] as const)('labels the selector trigger in %s', (locale, label) => {
  const html = renderToStaticMarkup(
    <WorkspaceSwitcher locale={locale} userId="user" active={null} unavailable={false} />,
  );
  expect(html).toContain(label);
  expect(html).toContain('aria-haspopup="menu"');
});
