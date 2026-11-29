import { expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { RenameOrganizationForm } from './rename-organization-form';

vi.mock('next/navigation', () => ({ useRouter: () => ({}) }));
vi.mock('@/hooks/use-action-mutation', () => ({ useActionMutation: () => ({}) }));
vi.mock('../actions/workspace', () => ({ renameOrganizationAction: vi.fn() }));

it('labels and prepopulates the editable name of the active organization', () => {
  const html = renderToStaticMarkup(
    <RenameOrganizationForm
      locale="es"
      userId="user"
      organization={{ role: 'owner', id: 'org', name: 'Estudio Arco', slug: 'estudio-arco' }}
    />,
  );
  expect(html).toContain('Cambiar nombre de la organización');
  expect(html).toContain('Nombre de la organización');
  expect(html).toContain('value="Estudio Arco"');
  expect(html).toContain('Guardar nombre');
});
