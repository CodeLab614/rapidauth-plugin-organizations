import { expect, it } from 'vitest';
import { memberCapabilities } from './policy';

const member = { role: 'member', suspended: false, eligibleOwner: true } as const;
const admin = { ...member, role: 'admin' } as const;
const none = { changeRole: false, suspend: false, restore: false, remove: false, transfer: false };

it('only gives owners control over other administrator memberships', () => {
  expect(memberCapabilities('owner', admin, false)).toEqual({
    changeRole: true,
    suspend: true,
    restore: false,
    remove: true,
    transfer: true,
  });
  expect(memberCapabilities('admin', admin, false)).toEqual(none);
  expect(memberCapabilities('member', admin, false)).toEqual(none);
});

it('lets administrators manage basic members without promoting or transferring', () => {
  expect(memberCapabilities('admin', member, false)).toEqual({
    changeRole: false,
    suspend: true,
    restore: false,
    remove: true,
    transfer: false,
  });
  expect(memberCapabilities('owner', member, true)).toEqual(none);
  expect(memberCapabilities('owner', { ...member, role: 'owner' }, false)).toEqual(none);
});

it('preserves suspended roles, and only transfers to eligible active memberships', () => {
  expect(memberCapabilities('owner', { ...member, suspended: true }, false)).toEqual({
    changeRole: false,
    suspend: false,
    restore: true,
    remove: true,
    transfer: false,
  });
  expect(memberCapabilities('owner', { ...member, eligibleOwner: false }, false).transfer).toBe(
    false,
  );
});
