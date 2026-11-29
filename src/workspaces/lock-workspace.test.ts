import type { Prisma } from '@prisma/client';
import { expect, it, vi } from 'vitest';
import { lockWorkspaceAccount, lockWorkspaceRole } from './lock-workspace';

it('locks the current active account and session using bound identifiers', async () => {
  const $queryRaw = vi.fn().mockResolvedValue([{ activeOrganizationId: 'org' }]);
  const tx = { $queryRaw } as unknown as Prisma.TransactionClient;
  const viewer = { user: { id: 'user' }, session: { id: 'session' } };
  await expect(lockWorkspaceAccount(viewer, tx)).resolves.toEqual({ activeOrganizationId: 'org' });
  const [sql, ...values] = $queryRaw.mock.calls[0];
  expect((sql as string[]).join('')).toContain('FOR UPDATE OF s');
  expect((sql as string[]).join('')).toContain('FOR SHARE OF u');
  expect(values).toEqual(['session', 'user']);
});

it('locks the requested membership and accepts only known roles', async () => {
  const $queryRaw = vi
    .fn()
    .mockResolvedValueOnce([{ role: 'member' }])
    .mockResolvedValueOnce([]);
  const tx = { $queryRaw } as unknown as Prisma.TransactionClient;
  await expect(lockWorkspaceRole('user', 'org', tx)).resolves.toBe('member');
  const [sql, ...values] = $queryRaw.mock.calls[0];
  expect((sql as string[]).join('')).toContain('FOR SHARE');
  expect(values).toEqual(['user', 'org']);
  await expect(lockWorkspaceRole('user', 'org', tx)).resolves.toBeNull();
});
