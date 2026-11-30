import { createRef } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import { CreateOrganizationDialog } from './create-organization-dialog';

const motion = vi.hoisted(() => vi.fn());

vi.mock('@/hooks/use-dialog-motion', () => ({ useDialogMotion: motion }));
vi.mock('@/components/ui/dialog', () => ({
  Dialog: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DialogContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DialogDescription: ({ children }: { children: React.ReactNode }) => <p>{children}</p>,
  DialogHeader: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DialogTitle: ({ children }: { children: React.ReactNode }) => <h2>{children}</h2>,
}));
vi.mock('./create-organization-form', () => ({ CreateOrganizationForm: () => <form /> }));

it('supplies the localized dialog heading and uses the dashboard dialog motion', () => {
  const html = renderToStaticMarkup(
    <CreateOrganizationDialog
      locale="es"
      userId="viewer"
      open
      onOpenChange={vi.fn()}
      trigger={createRef<HTMLButtonElement>()}
    />,
  );
  expect(html).toContain('Crear organización');
  expect(html).toContain('Crea un espacio compartido para tu equipo.');
  expect(motion).toHaveBeenCalledWith(null, true);
});
