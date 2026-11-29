import { organization } from 'better-auth/plugins/organization';

/** Registers the organization models and grants the first membership the owner role. */
export default function createOrganizationsAuthPlugin() {
  return organization({
    creatorRole: 'owner',
    schema: {
      member: { modelName: 'organizationMember' },
      invitation: { modelName: 'organizationInvitation' },
    },
  });
}
