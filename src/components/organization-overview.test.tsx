import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import { OrganizationOverview } from './organization-overview';

vi.mock('@/components/bar-breakdown', () => ({
  BarBreakdown: ({ items }: { items: { label: string }[] }) => (
    <div data-slot="bar-breakdown">{items.map(({ label }) => label).join(' ')}</div>
  ),
}));

it('reuses dashboard metrics, role breakdown and recent membership rows', () => {
  const html = renderToStaticMarkup(
    <OrganizationOverview
      organizationId="north"
      locale="es"
      data={{
        roles: { owner: 1, admin: 1, member: 1 },
        pending: 1,
        suspended: 0,
        recentMembers: [
          { id: 'one', role: 'owner', name: 'Lucía Vega', joinedAt: '2026-11-27T12:00:00.000Z' },
        ],
      }}
    />,
  );
  expect(html.match(/data-slot="metric-card"/g)).toHaveLength(3);
  expect(html).toContain('Equipo por rol');
  expect(html).toContain('data-slot="bar-breakdown"');
  expect(html).toContain('Lucía Vega');
  expect(html).toContain('/dashboard/extensions/organizations/members/north');
});

it('renders a localized empty preview when a workspace has no recent members', () => {
  const html = renderToStaticMarkup(
    <OrganizationOverview
      organizationId="north"
      locale="en"
      data={{
        roles: { owner: 0, admin: 0, member: 0 },
        pending: 0,
        suspended: 0,
        recentMembers: [],
      }}
    />,
  );
  expect(html).toContain('There are no active members to show yet.');
});
