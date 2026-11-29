import nodemailer from 'nodemailer';
import { render } from 'react-email';
import { Resend } from 'resend';
import { getEnv } from '@/lib/env';
import { organizationMessages } from '../messages';
import { OrganizationInvitationEmail } from './invitation-email';
import { invitationUrl } from './links';
import type { InvitationMail } from './types';

/** Delivers the committed invitation with the host's configured email provider. */
export async function sendOrganizationInvitation(invitation: InvitationMail) {
  const options = getEnv().config.email;
  const { email } = organizationMessages[invitation.locale].invitations;
  const href = invitationUrl(invitation.id);
  const subject = email.subject.replace('{organization}', () => invitation.organization);
  const html = await render(OrganizationInvitationEmail({ invitation, href }));
  const message = { from: options.from, to: invitation.email, subject, html };

  if (options.provider === 'mailpit') {
    const address = new URL(`smtp://${options.mailpitSmtpAddress}`);
    const transport = nodemailer.createTransport({
      host: address.hostname,
      port: Number(address.port) || 1025,
      secure: false,
      ignoreTLS: true,
      connectionTimeout: 5000,
      greetingTimeout: 5000,
      socketTimeout: 10000,
    });
    try {
      await transport.sendMail(message);
    } finally {
      transport.close();
    }
    return;
  }

  const resend = new Resend(options.resendApiKey?.trim());
  const result = await resend.emails.send(message, {
    idempotencyKey: `organization-invitation/${invitation.id}`,
  });
  if (result.error) {
    throw new Error('The email provider rejected the invitation.');
  }
}
