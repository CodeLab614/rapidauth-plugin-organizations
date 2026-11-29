import { expect, it } from 'vitest';
import { memberCommand } from './schema';

it('accepts scoped operations and reserves ownership for transfers', () => {
  const command = { kind: 'changeRole', organizationId: 'org', memberId: 'member', role: 'admin' };
  expect(memberCommand.parse(command)).toEqual(command);
  expect(memberCommand.safeParse({ ...command, role: 'owner' }).success).toBe(false);
  expect(
    memberCommand.safeParse({ kind: 'transfer', organizationId: 'org', memberId: 'member' })
      .success,
  ).toBe(true);
  expect(
    memberCommand.safeParse({ kind: 'leave', organizationId: 'org', memberId: 'someone-else' })
      .success,
  ).toBe(false);
});
