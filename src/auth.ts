import type { BetterAuthPlugin } from 'better-auth';
import { organization } from 'better-auth/plugins/organization';
import { invitationLifetimeSeconds } from './invitations/links';
import { atomicAccountDeletion } from './members/atomic-account-deletion';

/** Registers the organization models and grants the first membership the owner role. */
// eslint-disable-next-line func-names, import-x/no-anonymous-default-export -- RapidAuth names this factory in its generated registry.
export default function () {
  const plugin = organization({
    creatorRole: 'owner',
    invitationExpiresIn: invitationLifetimeSeconds,
    requireEmailVerificationOnInvitation: true,
    schema: {
      member: { modelName: 'organizationMember' },
      invitation: { modelName: 'organizationInvitation' },
    },
  });
  return {
    ...plugin,
    hooks: {
      before: [
        {
          matcher: ({ path }) => path === '/delete-user' || path === '/delete-user/callback',
          handler: atomicAccountDeletion,
        },
      ],
    },
  } satisfies BetterAuthPlugin;
}
