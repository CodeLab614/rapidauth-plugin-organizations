import { beforeEach, expect, it, vi } from 'vitest';
import { invitationTransaction } from './transaction';

const mocks = vi.hoisted(() => ({ adapter: vi.fn(), transaction: vi.fn() }));
vi.mock('@/lib/auth', () => ({ auth: { options: {} } }));
vi.mock('@/lib/prisma', () => ({ prisma: { $transaction: mocks.transaction } }));
vi.mock('better-auth/adapters/prisma', () => ({ prismaAdapter: mocks.adapter }));
vi.mock('@better-auth/core/context', () => ({
  runWithTransaction: (
    adapter: { transaction: (callback: () => unknown) => unknown },
    execute: () => unknown,
  ) => adapter.transaction(execute),
}));

beforeEach(() => vi.resetAllMocks());

it('prepares the write and binds Better Auth to the real transaction client', async () => {
  const tx = { fixture: true };
  const phases: string[] = [];
  mocks.adapter.mockReturnValue(() => ({}));
  mocks.transaction.mockImplementation(async (work: (value: typeof tx) => Promise<unknown>) => {
    phases.push('begin');
    const result = await work(tx);
    phases.push('commit');
    return result;
  });
  const payload = await invitationTransaction(
    async (client) => {
      expect(client).toBe(tx);
      phases.push('authorize');
      return 'organizationId';
    },
    async (prepared) => {
      phases.push('better-auth');
      return prepared;
    },
  );
  expect(payload).toBe('organizationId');
  expect(phases).toEqual(['begin', 'authorize', 'better-auth', 'commit']);
  expect(mocks.adapter).toHaveBeenLastCalledWith(tx, { provider: 'postgresql' });
});
