import type { Prisma } from '@prisma/client';
import { expect, it, vi } from 'vitest';
import { lockInvitationOrganization, lockPendingInvitation } from './locks';

it('locks both the organization and the pending invitation by bound database IDs', async () => {
  const $queryRaw = vi
    .fn()
    .mockResolvedValueOnce([{ name: 'Studio' }])
    .mockResolvedValueOnce([]);
  const tx = { $queryRaw } as unknown as Prisma.TransactionClient;
  await expect(lockInvitationOrganization(tx, 'org')).resolves.toEqual({ name: 'Studio' });
  await expect(lockPendingInvitation(tx, 'org', 'invite')).resolves.toBeNull();
  const [first, second] = $queryRaw.mock.calls;
  expect((first[0] as string[]).join('')).toContain('FOR UPDATE');
  expect(first.slice(1)).toEqual(['org']);
  expect((second[0] as string[]).join('')).toContain("status = 'pending'");
  expect(second.slice(1)).toEqual(['invite', 'org']);
});
