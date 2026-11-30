import type { Prisma } from '@prisma/client';
import { expect, it, vi } from 'vitest';
import { lockMember, lockMembers } from './lock-member';

it('binds the target and organization and rejects unknown stored roles', async () => {
  const raw = vi
    .fn()
    .mockResolvedValueOnce([
      { id: 'member', userId: 'person', role: 'admin', suspended: true, eligibleOwner: true },
    ])
    .mockResolvedValueOnce([
      { id: 'other', userId: 'em', role: 'unrecognized', suspended: false, eligibleOwner: true },
    ]);
  const tx = { $queryRaw: raw } as unknown as Prisma.TransactionClient;
  await expect(lockMember(tx, 'org', { memberId: 'member' })).resolves.toMatchObject({
    role: 'admin',
    suspended: true,
  });
  expect(raw.mock.calls[0][1]).toBe('org');
  expect(raw.mock.calls[0][2]).toMatchObject({ values: ['member'] });
  await expect(lockMember(tx, 'org', { userId: 'em' })).resolves.toBeNull();
  expect(raw.mock.calls[1][2]).toMatchObject({ values: ['em'] });
});

it('locks only the selected membership IDs in the requested organization', async () => {
  const raw = vi.fn().mockResolvedValue([
    { id: 'one', userId: 'person', role: 'member', suspended: false, eligibleOwner: true },
    { id: 'two', userId: 'other', role: 'admin', suspended: false, eligibleOwner: true },
  ]);
  const tx = { $queryRaw: raw } as unknown as Prisma.TransactionClient;
  await expect(lockMembers(tx, 'org', ['one', 'two'])).resolves.toMatchObject([
    { id: 'one' },
    { id: 'two' },
  ]);
  expect(raw.mock.calls[0][1]).toBe('org');
  expect(raw.mock.calls[0][2]).toMatchObject({ values: ['one', 'two'] });
});
