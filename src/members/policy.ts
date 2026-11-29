import type { ManagedMemberRow, MemberRole } from './types';

// Permission fields are used by both the action and the row menu.
type MemberTarget = Pick<ManagedMemberRow, 'role' | 'suspended' | 'eligibleOwner'>;

/** Determines permissions from the actor and target's memberships in the same organization. */
export function memberCapabilities(actor: MemberRole, target: MemberTarget, isSelf: boolean) {
  const manages =
    !isSelf &&
    target.role !== 'owner' &&
    (actor === 'owner' || (actor === 'admin' && target.role === 'member'));
  const active = manages && !target.suspended;
  return {
    changeRole: active && actor === 'owner',
    suspend: active,
    restore: manages && target.suspended,
    remove: manages,
    transfer: active && actor === 'owner' && target.eligibleOwner,
  };
}
