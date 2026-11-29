# Validate Organizations 0.1.0

[Español](../es/validacion-v0.1.0.md)

The manifest accepts RapidAuth `2.12.0` through the remaining `2.x` releases.
To repeat validation, use RapidAuth `2.12.0`, Better Auth `1.7.15` and a test
PostgreSQL database. For projects initialized with `project:init`, the
installer reads `template.version` from `.setup/project.json`. Use a
compatible template revision for the checkout.

## Clean installation

Use a clean host and an empty test database. Point the host catalog to
the clone tagged locally as `v0.1.0`.
Follow the README to preview and apply the installation and check the ID,
origin and commit in `.setup/plugins.lock.json`.

```bash
bun install
bun run plugin:install organizations@0.1.0 --dry-run
bun run plugin:install organizations@0.1.0
bun install
bun run db:deploy
bunx --no-install prisma migrate diff --from-config-datasource --to-schema prisma --exit-code
bun run test plugins/organizations
bun run typecheck
```

Repeat the installation to check that it leaves one copy of the routes,
registrations and migrations. With the test services running, sign in and locate
the workspace picker below the dashboard logo. Confirm the create dialog opens
there and the overview shows a skeleton while loading.

## Update from a local source

Start with a separate host and empty database. For the first release,
test with a synthetic `v0.0.9` base from block C,
commit `6ecac3c`. Adjust the version in a test clone. Tag the candidate
as `v0.1.0` in the same test source. Install the base, apply its
migrations and add a test organization, memberships and invitations.
Keep a local customization to a source file that is independent of the
candidate change.

```bash
bun run plugin:update organizations@0.1.0 --dry-run
bun run plugin:update organizations@0.1.0
bun install
bun run db:deploy
bunx --no-install prisma migrate diff --from-config-datasource --to-schema prisma --exit-code
```

Check that the lock advances and existing rows and customizations remain.
Verify the new migration applies once. Repeat the update to confirm the
installer recognizes the installed version. The update uses the previous
origin and commit recorded in the lock.

## Flows to verify

| Flow                  | Expected result                                                                                                                           |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Create or rename      | An eligible account becomes owner of a new organization. Renaming requires a management role in that workspace.                           |
| Switch workspaces     | The picker reflects current memberships. Revoking the active workspace returns the dashboard to personal space.                           |
| Invite and accept     | Mail arrives in the local inbox. The active, verified account with the matching email can accept.                                         |
| Manage members        | Roles are scoped to an organization. Suspension, restoration and revocation change its access.                                            |
| Transfer ownership    | Both role changes commit with both audit records. The last owner is protected.                                                            |
| Resources and cursors | Notes and changes stay in the requested organization. An account can edit in one space and read in another. Foreign cursors are rejected. |

## Check the official source

After publishing `v0.1.0`, repeat the clean installation with the
official RapidAuth catalog. Confirm the origin in
`.setup/plugins.lock.json` is the public repository and the commit
matches the published tag. Apply migrations and open the workspace picker
below the dashboard logo in that checkout.

[Organization resources guide](organization-resources.md)
