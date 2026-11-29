import { expect, it, vi } from 'vitest';
import { atomicAccountDeletion } from './atomic-account-deletion';

const { transaction } = vi.hoisted(() => ({ transaction: vi.fn() }));
vi.mock('better-auth/api', () => ({ createAuthMiddleware: (handler: unknown) => handler }));
vi.mock('../workspaces/organization-transaction', () => ({ organizationTransaction: transaction }));

it('scopes the account actor and executes the original deletion in the shared transaction', async () => {
  const $queryRaw = vi.fn();
  const deleteUser = vi.fn().mockRejectedValue(new Error('last owner'));
  const unaffected = vi.fn();
  transaction.mockImplementation(async (_options, prepare, execute) => {
    await prepare({ $queryRaw });
    return execute();
  });

  const request = { context: { internalAdapter: { deleteUser, unaffected } } };
  const wrapped = await atomicAccountDeletion(
    request as unknown as Parameters<typeof atomicAccountDeletion>[0],
  );
  const { internalAdapter } = wrapped.context.context;
  expect(internalAdapter).toMatchObject({ unaffected });
  await expect(internalAdapter.deleteUser('owner')).rejects.toThrow('last owner');
  expect($queryRaw.mock.calls[0][1]).toBe('owner');
  expect(deleteUser).toHaveBeenCalledWith('owner');
  expect(request.context.internalAdapter.deleteUser).toBe(deleteUser);
});
