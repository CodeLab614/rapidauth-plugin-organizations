import { APIError } from 'better-auth/api';
import { beforeEach, expect, it, vi } from 'vitest';
import { InvitationError, runInvitationAction } from './run-action';

const mocks = vi.hoisted(() => ({ session: vi.fn(), report: vi.fn() }));
vi.mock('@/lib/i18n/project-locale', () => ({ PROJECT_LOCALE: 'en' }));
vi.mock('@/lib/i18n/server', () => ({ getRequestLocale: async () => 'es' }));
vi.mock('@/lib/auth', () => ({ getSession: mocks.session }));
vi.mock('@/lib/report-error', () => ({ reportError: mocks.report }));
vi.mock('next/headers', () => ({
  cookies: async () => ({ toString: () => 'current=session' }),
  headers: async () => new Headers({ cookie: 'stale=session' }),
}));

beforeEach(() => vi.resetAllMocks());

it('requires a session and forwards current cookies', async () => {
  const action = vi
    .fn()
    .mockResolvedValue({ response: 'success', message: '', data: { organizationId: 'org' } });
  await expect(runInvitationAction('accept', action)).resolves.toMatchObject({ response: 'error' });
  expect(action).not.toHaveBeenCalled();
  mocks.session.mockResolvedValue({ user: { id: 'user' } });
  await expect(runInvitationAction('accept', action)).resolves.toMatchObject({
    response: 'success',
  });
  expect(action.mock.calls[0][0].headers.get('cookie')).toBe('current=session');
});

it('localizes domain and Better Auth errors without exposing raw provider outcomes', async () => {
  mocks.session.mockResolvedValue({ user: { id: 'user' } });
  await expect(
    runInvitationAction('accept', async () => {
      throw new InvitationError('wrongEmail');
    }),
  ).resolves.toMatchObject({ message: 'Inicia sesión con el correo que recibió esta invitación.' });
  await expect(
    runInvitationAction('accept', async () => {
      throw APIError.from('BAD_REQUEST', {
        code: 'INVITATION_NOT_FOUND',
        message: 'Internal message',
      });
    }),
  ).resolves.toMatchObject({ message: 'Esta invitación no está disponible, venció o ya se usó.' });
  expect(mocks.report).not.toHaveBeenCalled();
});
