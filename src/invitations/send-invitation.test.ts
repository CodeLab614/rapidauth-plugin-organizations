import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { sendOrganizationInvitation } from './send-invitation';

const mocks = vi.hoisted(() => ({
  provider: vi.fn(),
  send: vi.fn(),
  smtp: vi.fn(),
  close: vi.fn(),
}));
vi.mock('@/lib/env', () => ({ getEnv: () => ({ config: { email: mocks.provider() } }) }));
vi.mock('resend', () => ({
  Resend: class {
    emails = { send: mocks.send };
  },
}));
vi.mock('nodemailer', () => ({
  default: { createTransport: () => ({ sendMail: mocks.smtp, close: mocks.close }) },
}));

const invite = {
  id: 'id',
  organization: 'Estudio',
  email: 'guest@example.test',
  locale: 'es',
} as const;
beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv('BETTER_AUTH_URL', 'https://example.test');
});

afterEach(() => vi.unstubAllEnvs());

it('uses idempotent Resend delivery with the recipient locale', async () => {
  mocks.provider.mockReturnValue({ provider: 'resend', from: 'sender@example.test' });
  mocks.send.mockResolvedValue({ error: null });
  await sendOrganizationInvitation(invite);
  expect(mocks.send).toHaveBeenCalledWith(
    expect.objectContaining({
      to: invite.email,
      subject: 'Te invitamos a unirte a Estudio',
      html: expect.stringContaining('lang="es"'),
    }),
    { idempotencyKey: 'organization-invitation/id' },
  );
});

it('uses the local SMTP transport when configured and closes it after failure', async () => {
  mocks.provider.mockReturnValue({
    provider: 'mailpit',
    from: 'sender@example.test',
    mailpitSmtpAddress: '127.0.0.1:1025',
  });
  mocks.smtp.mockRejectedValue(new Error('SMTP unavailable'));
  await expect(sendOrganizationInvitation(invite)).rejects.toThrow('SMTP unavailable');
  expect(mocks.close).toHaveBeenCalled();
  expect(mocks.send).not.toHaveBeenCalled();
});
