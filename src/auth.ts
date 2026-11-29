import { organization } from 'better-auth/plugins/organization';
import { invitationLifetimeSeconds } from './invitations/links';

/** Registers the organization models and grants the first membership the owner role. */
// eslint-disable-next-line func-names, import-x/no-anonymous-default-export -- RapidAuth names this factory in its generated registry.
export default function () {
  return organization({
    creatorRole: 'owner',
    invitationExpiresIn: invitationLifetimeSeconds,
    requireEmailVerificationOnInvitation: true,
    schema: {
      member: { modelName: 'organizationMember' },
      invitation: { modelName: 'organizationInvitation' },
    },
  });
}
