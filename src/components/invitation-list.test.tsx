import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import { InvitationList } from './invitation-list';

vi.mock('next/navigation', () => ({ useRouter: () => ({}) }));
vi.mock('@/hooks/use-action-mutation', () => ({ useActionMutation: () => ({}) }));
vi.mock('@/hooks/use-cursor-query', () => ({
  useCursorQuery: () => ({ rows: [], status: 'idle' }),
}));
vi.mock('@/components/data-list', () => ({ DataList: () => null }));
vi.mock('../actions/manage-invitation', () => ({ manageOrganizationInvitationAction: vi.fn() }));

it('renders a localized pending directory', () => {
  const html = renderToStaticMarkup(
    <InvitationList locale="es" organizationId="org" userId="viewer" />,
  );
  expect(html).toContain('Invitaciones pendientes');
});
