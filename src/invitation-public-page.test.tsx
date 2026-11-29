import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, expect, it, vi } from 'vitest';
import OrganizationInvitationPage from './invitation-public-page';

const { getSession, getRequestLocale } = vi.hoisted(() => ({
  getSession: vi.fn(),
  getRequestLocale: vi.fn(),
}));
vi.mock('@/lib/auth', () => ({ getSession }));
vi.mock('@/lib/i18n/server', () => ({ getRequestLocale }));
vi.mock('@/components/public-shell', () => ({
  PublicShell: ({ children }: { children: ReactNode }) => <main>{children}</main>,
}));
vi.mock('./components/accept-organization-invitation', () => ({
  AcceptOrganizationInvitation: () => <button type="button">Accept</button>,
}));

beforeEach(() => {
  getSession.mockReset();
  getRequestLocale.mockResolvedValue('en');
});

it('offers sign in and registration in the effective RapidAuth language', async () => {
  getRequestLocale.mockResolvedValue('es');
  const html = renderToStaticMarkup(
    await OrganizationInvitationPage({
      searchParams: Promise.resolve({ id: 'invite' }),
    }),
  );
  expect(html).toContain('Invitación a una organización');
  expect(html).toContain('href="/auth/login"');
  expect(html).toContain('href="/auth/register"');
});

it('requires an explicit acceptance for a signed-in session and rejects missing IDs', async () => {
  getSession.mockResolvedValue({ user: { id: 'recipient' } });
  const valid = renderToStaticMarkup(
    await OrganizationInvitationPage({
      searchParams: Promise.resolve({ id: 'invite' }),
    }),
  );
  expect(valid).toContain('Organization invitation');
  expect(valid).toContain('>Accept</button>');
  const missing = renderToStaticMarkup(
    await OrganizationInvitationPage({ searchParams: Promise.resolve({}) }),
  );
  expect(missing).toContain('This invitation is unavailable');
  expect(missing).not.toContain('>Accept</button>');
});
