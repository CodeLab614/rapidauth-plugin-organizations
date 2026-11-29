import { createAuthMiddleware } from 'better-auth/api';

/** Keeps Better Auth's session, credential and user deletions in one transaction. */
export const atomicAccountDeletion = createAuthMiddleware(async ({ context }) => {
  const { internalAdapter } = context;
  return {
    context: {
      context: {
        internalAdapter: {
          ...internalAdapter,
          async deleteUser(userId: string) {
            // The generated plugin registry can be loaded without a database connection.
            const { organizationTransaction } =
              await import('../workspaces/organization-transaction');
            await organizationTransaction(
              context.options,
              async (tx) => {
                await tx.$queryRaw`SELECT set_config('rapidauth.organization_actor', ${userId}, true) AS actor`;
              },
              () => internalAdapter.deleteUser(userId),
            );
          },
        },
      },
    },
  };
});
