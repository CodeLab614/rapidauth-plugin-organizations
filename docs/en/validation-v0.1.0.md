# Validate Organizations 0.1.0

[Español](../es/validacion-v0.1.0.md) · [Organizations guide](organizations-guide.md)

Use a disposable RapidAuth checkout and PostgreSQL database. The published
plugin uses the Git tag `0.1.0` and the release title `v0.1.0`. The public
installation was checked with RapidAuth `2.12.0-rc.2`, source commit
`c1391880`, and plug-in commit `3ebbc53`.
[RapidAuth candidate](https://github.com/CodeLab614/rapidauth/releases/tag/2.12.0-rc.2) ·
[Organizations release](https://github.com/CodeLab614/rapidauth-plugin-organizations/releases/tag/0.1.0)

## Verify the official installation

1. Prepare the [local host](organizations-guide.md#prepare-a-local-host) and
   follow [Install from the official catalog](organizations-guide.md#install-from-the-official-catalog).
   Use the default catalog in this checkout. Check that the dry run leaves
   project files unchanged.
2. After applying the installation, verify that the `organizations` entry
   in `.setup/plugins.lock.json` records the public origin, version `0.1.0`
   and commit `3ebbc53` in full. Run the same install again and check that it
   reports the version is already installed. Confirm that the commit and
   lockfile are unchanged, with one set of generated routes, registrations
   and migrations.
3. From the host root, run the checks below against the test database.
   Prisma should report no schema difference. Repeat `db:deploy` to confirm
   there are no pending migrations.

```bash
bunx --no-install prisma migrate diff --from-config-datasource --to-schema prisma --exit-code
bun run test plugins/organizations
bun run typecheck
bun run lint
```

4. Start the host and sign in with an active account whose email is verified.
   Check that the workspace picker appears below the dashboard logo. Create
   an organization, select it, and send an invitation to a test address.
   Check delivery in Mailpit and accept with the active, verified recipient.
   In the recipient's workspace, check that **Home** and **Settings** appear
   for the member role. [Create and switch workspaces](organizations-guide.md#create-and-switch-workspaces) ·
   [Send and accept invitations](organizations-guide.md#send-and-accept-invitations)

## Test a development revision

1. Use a new host checkout, test database and a local clone of Organizations.
   In the plugin clone, check out the commit you want to install. Make sure
   its `plugin.json` declares the version you will request.
2. Create a local tag using that version without a prefix. For example, in a
   clone made with `--no-tags` and a commit whose manifest version is `0.1.0`:

   ```bash
   git tag 0.1.0
   git show refs/tags/0.1.0:plugin.json
   ```

3. In the disposable RapidAuth checkout, edit only the `organizations`
   entry in `scripts/plugins/official-sources.json` to point to the plugin
   clone using its absolute `file://` URL. For example,
   `file:///tmp/organizations-development`.
4. Run the install procedure from the host root and apply its migrations.
   The lockfile should identify the local origin and the commit resolved from
   the local tag. Run the checks above on the resulting installation.
   [RapidAuth plugin development](https://github.com/CodeLab614/rapidauth/blob/c1391880/docs/en/21-plugin-development.md)

## Verify an upgrade between revisions

Use a separate disposable host, plugin source and PostgreSQL database. To
exercise an upgrade to the first release, create a synthetic `0.0.9` revision
from plugin commit `6ecac3c`. In the disposable plugin source, set the manifest
version to `0.0.9` and its exclusive compatibility bound to `3.0.0` so the
test host accepts it. Commit those fixture changes and tag that revision
`0.0.9`. In the same test source, make the target commit available as
`0.1.0`. Install `organizations@0.0.9` from that local origin and apply
its migrations. Add a test organization, a membership and a pending invitation.
Edit an installed source file independently of the candidate changes.

From the disposable host root, preview and apply the update.

```bash
bun run plugin:update organizations@0.1.0 --dry-run
bun run plugin:update organizations@0.1.0
bun install
bun run db:deploy
bunx --no-install prisma migrate diff --from-config-datasource --to-schema prisma --exit-code
```

Check that the lockfile advances to the target commit and keeps the same
origin. Verify that the organization, membership, pending invitation and
local edit remain. Repeat the update to verify it recognizes the installed
version, then repeat migration deployment to check there is nothing pending.

## Additional checks

| Flow | Expected result |
| --- | --- |
| Create or rename | An eligible account becomes owner of a new organization. Only an owner or administrator can rename it. An invalid or duplicate identifier creates no organization. |
| Switch workspaces | The picker follows current memberships. Revoking access to the active organization returns the dashboard to personal space without changing access to other organizations. |
| Invite and accept | Mail reaches the local inbox. Acceptance requires an active, verified account with the matching address. A new account returns to the original link after verification. Resending or canceling invalidates the earlier link. |
| Manage members | Suspension and restoration change access while keeping role and membership. Revocation removes membership. A global RapidAuth administrator without membership cannot open the directory. |
| Transfer ownership | The target becomes owner, the prior owner becomes administrator and both changes appear in the membership history. The last active owner cannot leave or delete their RapidAuth account. |
| Resources and cursors | Notes and writes stay in the requested organization. A single account can edit in one organization and read in another. Cursors from another organization or account are rejected. |

[Organization resources guide](organization-resources.md)

## Clean up the test environment

Stop the host and any services started for the test. If you used the
dedicated Compose project from the guide, run the following in that
disposable host root to remove its containers and database volume.

```bash
docker compose -p rapidauth-organizations-check -f docker/compose.yaml down --volumes
```

Delete the disposable host and plugin clones and any other test databases or
mailboxes started for the check. Record the exact host and plugin revisions,
commands, results and any unchecked cases in the PR.
