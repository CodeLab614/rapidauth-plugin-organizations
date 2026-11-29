import { expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { CreateOrganizationForm } from './create-organization-form';

vi.mock('@/hooks/use-action-mutation', () => ({ useActionMutation: () => ({}) }));

vi.mock('../actions/create-organization', () => ({
  createOrganizationAction: vi.fn(),
}));

it('renders labeled required fields and identifier guidance', () => {
  const html = renderToStaticMarkup(<CreateOrganizationForm locale="en" userId="fixture-user" />);
  expect(html).toContain('Organization name');
  expect(html).toContain('Organization identifier');
  expect(html).toContain('for example arco-studio');
  expect(html).toContain('name="name"');
  expect(html).toContain('name="slug"');
  expect(html).toContain('aria-describedby');
  expect(html.match(/\brequired=""/g)).toHaveLength(2);
});
