import { runWithTransaction } from '@better-auth/core/context';
import type { Prisma } from '@prisma/client';
import type { BetterAuthOptions } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { prisma } from '@/lib/prisma';

/** Runs authorization and all Better Auth writes in the same PostgreSQL transaction. */
export function organizationTransaction<Prepared, Result>(
  options: BetterAuthOptions,
  prepare: (tx: Prisma.TransactionClient) => Promise<Prepared>,
  execute: (prepared: Prepared) => Promise<Result>,
) {
  const adapter = prismaAdapter(prisma, { provider: 'postgresql', transaction: true })(options);
  let context: { prepared: Prepared } | undefined;

  return runWithTransaction(
    {
      ...adapter,
      transaction: (work) =>
        prisma.$transaction(async (tx) => {
          context = { prepared: await prepare(tx) };
          return work(prismaAdapter(tx, { provider: 'postgresql' })(options));
        }),
    },
    () => {
      if (!context) {
        throw new Error('The organization transaction did not initialize.');
      }
      return execute(context.prepared);
    },
  );
}
