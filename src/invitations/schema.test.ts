import { expect, it } from 'vitest';
import { invitationCommand, invitationIdSchema, normalizeInviteEmail } from './schema';

it('accepts only member invitations from the organization panel', () => {
  const input = {
    kind: 'create',
    organizationId: 'studio',
    email: ' New@Example.com ',
    locale: 'es',
  };
  expect(invitationCommand.parse(input)).toEqual({ ...input, email: 'new@example.com' });
  expect(invitationCommand.safeParse({ ...input, role: 'owner' }).success).toBe(false);
  expect(invitationCommand.safeParse({ ...input, locale: 'fr' }).success).toBe(false);
});

it('requires a scoped organization and invitation ID for existing invitations', () => {
  expect(invitationCommand.safeParse({ kind: 'resend', invitationId: 'abc' }).success).toBe(false);
  expect(
    invitationCommand.safeParse({
      kind: 'cancel',
      organizationId: 'studio',
      invitationId: 'bad/id',
    }).success,
  ).toBe(false);
  expect(invitationIdSchema.safeParse('a1Eb_02-12').success).toBe(true);
  expect(normalizeInviteEmail(' Recipient@Example.Test ')).toBe('recipient@example.test');
});
