import { organization } from 'better-auth/plugins/organization';

/** Registers the organization models and grants the first membership the owner role. */
// eslint-disable-next-line func-names, import-x/no-anonymous-default-export -- RapidAuth names this factory in its generated registry.
export default function () {
  return organization({
    creatorRole: 'owner',
    schema: {
      member: { modelName: 'organizationMember' },
      invitation: { modelName: 'organizationInvitation' },
    },
  });
}
