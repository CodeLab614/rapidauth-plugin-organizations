import { runWithTransaction } from '@better-auth/core/context';
import type { Prisma } from '@prisma/client';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

/** Runs authorization and all Better Auth writes in the same PostgreSQL transaction. */
export function invitationTransaction<Prepared, Result>(
  prepare: (tx: Prisma.TransactionClient) => Promise<Prepared>,
  execute: (prepared: Prepared) => Promise<Result>,
) {
  const adapter = prismaAdapter(prisma, { provider: 'postgresql', transaction: true })(
    auth.options,
  );
  let context: { prepared: Prepared } | undefined;

  return runWithTransaction(
    {
      ...adapter,
      transaction: (work) =>
        prisma.$transaction(async (tx) => {
          context = { prepared: await prepare(tx) };
          return work(prismaAdapter(tx, { provider: 'postgresql' })(auth.options));
        }),
    },
    () => {
      if (!context) {
        throw new Error('The invitation transaction did not initialize.');
      }
      return execute(context.prepared);
    },
  );
}
