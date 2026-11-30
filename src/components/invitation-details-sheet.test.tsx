import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import type * as SharedSheet from '@/components/ui/sheet';
import { InvitationDetailsSheet } from './invitation-details-sheet';

vi.mock('@/components/ui/sheet', async (load) => ({
  ...(await load<typeof SharedSheet>()),
  SheetContent: ({ children }: { children: ReactNode }) => <div role="dialog">{children}</div>,
}));

it('shows the recipient, dates, status and the available actions', () => {
  const html = renderToStaticMarkup(
    <InvitationDetailsSheet
      row={{
        id: 'invitation',
        email: 'ada@example.test',
        expired: true,
        createdAt: '2026-11-20T00:00:00.000Z',
        expiresAt: '2026-11-27T00:00:00.000Z',
      }}
      locale="es"
      pending={false}
      onClose={vi.fn()}
      onResend={vi.fn()}
      onCancelInvitation={vi.fn()}
    />,
  );
  expect(html).toContain('ada@example.test');
  expect(html).toContain('Vencida');
  expect(html).toContain('2026-11-27');
  expect(html).toContain('Reenviar invitación');
  expect(html).toContain('Cancelar invitación');
});
