import type { Prisma } from '@prisma/client';
import { expect, it, vi } from 'vitest';
import { lockPendingInvitation } from './locks';

it('locks the pending invitation by bound database IDs', async () => {
  const $queryRaw = vi.fn().mockResolvedValue([]);
  const tx = { $queryRaw } as unknown as Prisma.TransactionClient;
  await expect(lockPendingInvitation(tx, 'org', 'invite')).resolves.toBeNull();
  const [first] = $queryRaw.mock.calls;
  expect((first[0] as string[]).join('')).toContain('FOR UPDATE');
  expect((first[0] as string[]).join('')).toContain("status = 'pending'");
  expect(first.slice(1)).toEqual(['invite', 'org']);
});
