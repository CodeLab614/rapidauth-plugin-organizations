# Organizations guide

[Español](../es/guia-de-organizaciones.md) · [Release validation](validation-v0.1.0.md)

Organizations gives RapidAuth accounts a personal workspace and access to the
organizations they belong to. Each organization has its own roles, membership,
and invitations. This guide covers the published Organizations `0.1.0`.

## Choose a compatible RapidAuth checkout

- The [manifest](../../plugin.json) declares RapidAuth `>=2.12.0 <3.0.0`
  and pins Better Auth and its core package to `1.7.15`. Use the Bun version
  specified by `packageManager` in the host's `package.json`.
- In a RapidAuth template checkout, the installer reads the host version in
  `package.json`. The published `2.12.0-rc.2` checkout reports `2.12.0`
  there and was verified with the official catalog. For a clean trial, keep
  that checkout in template mode and use a disposable PostgreSQL database.
- In a project created with `project:init`, the installer reads
  `template.version` in `.setup/project.json`. Check that the recorded
  version includes plugin workspace support and the unprefixed Git tag
  resolver. If it is missing or too old, follow RapidAuth's template update
  procedure. [Template updates](https://github.com/CodeLab614/rapidauth/blob/c1391880/docs/en/10-template-updates.md)
- Organizations reuses the host's PostgreSQL and Prisma setup, Better Auth
  sessions, and email configuration. Use the host's configured database and
  authentication. Configure email in RapidAuth to send organization
  invitations. [Host setup](https://github.com/CodeLab614/rapidauth/blob/c1391880/docs/en/00-manual-setup.md)

To reproduce the verified candidate checkout, run this from a directory
where you can create a temporary clone. Cloning RapidAuth requires access to
its repository. [RapidAuth candidate](https://github.com/CodeLab614/rapidauth/releases/tag/2.12.0-rc.2)

```bash
git clone --branch 2.12.0-rc.2 --depth 1 https://github.com/CodeLab614/rapidauth.git rapidauth-organizations-check
cd rapidauth-organizations-check
```

## Prepare a local host

If RapidAuth already has a working development configuration, use its
database, authentication and email settings. For a disposable clone using
Docker Compose, start PostgreSQL and Mailpit from the host root. The example
uses the default local ports and a dedicated Compose project name.
[Docker setup](https://github.com/CodeLab614/rapidauth/blob/c1391880/docs/en/03-docker.md)

```bash
docker compose -p rapidauth-organizations-check -f docker/compose.yaml up -d --wait db mailpit
cp .env.example .env
openssl rand -hex 32
```

The copy command is for a fresh clone with no `.env`. Put the generated
secret and the following values in its root `.env`.

| Setting | Value for this local example |
| --- | --- |
| `DATABASE_URL` | `postgresql://rapidauth:rapidauth@localhost:5432/rapidauth?sslmode=disable` |
| `BETTER_AUTH_URL` | `http://localhost:3000` |
| `BETTER_AUTH_SECRET` | Your generated 64-character hexadecimal value |
| `SUPPORT_EMAIL` | `support@example.invalid` |
| `RESEND_API_KEY` | Empty for local Mailpit delivery |
| `MAILPIT_SMTP_ADDRESS` | `localhost:1025` if using the default Compose ports |

For an existing host, keep its configured `FROM_EMAIL`. In production,
configure the public `BETTER_AUTH_URL`, a verified sender and the host's
Resend key to send invitations. The host URL becomes the origin of the links in
email. [Environment reference](https://github.com/CodeLab614/rapidauth/blob/c1391880/docs/en/01-environment-variables.md)

## Install from the official catalog

From the RapidAuth root, run these commands in order.

```bash
bun install
bun run plugin:install organizations@0.1.0 --dry-run
bun run plugin:install organizations@0.1.0
bun install
bun run db:deploy
```

1. The first `bun install` installs the host dependencies and runs its
   postinstall Prisma Client generation.
2. The dry run shows the resolved revision and proposed file changes,
   including the package changes, routes and Prisma schema. It leaves the
   project files as they were.
3. Run the install in an interactive terminal. Review the preview, choose
   **Yes** at **Apply this plugin preview?**, and press Enter. The default
   choice is **No**. A successful install prints the plugin version and its
   resolved commit.
4. The second `bun install` installs the dependencies declared by the plugin
   and generates Prisma Client against the new schema.
5. `bun run db:deploy` applies pending migrations to the PostgreSQL database
   configured in `DATABASE_URL`.

The installer uses the public [plugin repository](https://github.com/CodeLab614/rapidauth-plugin-organizations)
registered in the host catalog. It fetches Git tag `0.1.0`, whose
[GitHub release](https://github.com/CodeLab614/rapidauth-plugin-organizations/releases/tag/0.1.0)
is titled `v0.1.0`. Keep the catalog entry as supplied for a public install.

The install copies source into `plugins/organizations/` and projects the
dashboard, invitation page and API routes into the host. It registers the
workspace picker, Better Auth and translations, adds the Prisma models and
migrations, and records the install in `.setup/plugins.lock.json`.
[Manifest](../../plugin.json)

### Verify the installation

- Check the `organizations` entry in `.setup/plugins.lock.json`.
  Expect version `0.1.0`, origin
  `https://github.com/CodeLab614/rapidauth-plugin-organizations.git` and
  commit `3ebbc53c2b1cc1cc65933db37f64012c70217948`, the commit of the
  published tag.
- Repeat `bun run plugin:install organizations@0.1.0`. The installer reports
  that the version is already installed and keeps the recorded commit.
- Start the app with `bun dev` from the same root. Open
  [http://localhost:3000](http://localhost:3000) when using the local settings
  above. An empty database shows RapidAuth's first-admin setup. Use an active
  account with a verified email to sign in and find the workspace picker
  below the dashboard logo. [First-admin setup](https://github.com/CodeLab614/rapidauth/blob/c1391880/docs/en/00-manual-setup.md#9-start-the-app-and-create-the-admin)
- Create an organization and send a test invitation. The default local
  Mailpit inbox is [http://localhost:8025](http://localhost:8025).
  [Verification checklist](validation-v0.1.0.md)

For a deployment, build the host app with the installed plugin files and use
the host's deployment procedure for the database and app. An already built
RapidAuth image contains the files available when it was built.
[Deploying RapidAuth](https://github.com/CodeLab614/rapidauth/blob/c1391880/docs/en/08-deploy-to-a-vps.md)

## Create and switch workspaces

1. Open the picker below the dashboard logo and choose **Create organization**.
2. Enter a name of 1 to 80 characters. Review the suggested identifier.
   It accepts 2 to 64 lowercase letters and digits, with single hyphens
   between groups, for example `north-studio`.
3. Select **Create organization**. Your account becomes the first owner.
   Choose the organization in the picker to open it.
4. Select **Personal workspace** to return to your personal dashboard.
   The organization selection persists for the current session. Losing
   access to the selected organization returns the dashboard to your
   personal workspace.

[Creation validation](../../src/organization-schema.ts) ·
[Workspace actions](../../src/actions/workspace.ts)

### Dashboard and permissions

- **Home** shows the organization and membership. Owners and administrators
  can see active members, pending invitations, suspended memberships,
  role totals and up to four recent members.
- **Members** opens the directory for owners and administrators. Search
  by name or email, filter by role or membership status, or sort with
  the **Joined** column.
- **Invitations** lets owners and administrators send and manage invitations.
- **Settings** shows the organization identifier and your membership.
  Owners and administrators can rename the organization with **Save changes**.
  Renaming preserves the identifier. A basic member sees **Home** and **Settings**.

Permissions in the table apply to the selected organization. The global
RapidAuth role is separate from the membership.

| Action | Owner | Administrator | Member |
| --- | --- | --- | --- |
| View Home and Settings | Yes | Yes | Yes |
| Rename the organization | Yes | Yes | — |
| View the directory and manage invitations | Yes | Yes | — |
| Assign the administrator or member role to another active administrator or member | Yes | — | — |
| Suspend, restore or remove another membership | Administrators and members | Members | — |
| Transfer ownership to an eligible membership | Yes | — | — |
| Leave the organization | When another active owner remains | Yes | Yes |

[Membership policy](../../src/members/policy.ts) ·
[Dashboard navigation](../../src/dashboard-workspace.tsx)

### Manage memberships and ownership

Select a row in **Members** to see its available actions. For a batch, select
2 to 25 rows and open **Actions**. You can assign roles, suspend, restore
or remove a selection when you have permission for every selected membership.
Each batch runs in a single transaction. **Transfer ownership** is a
single-membership operation.

- **Suspend access** blocks access to this organization and keeps the
  membership and role. **Restore access** lets the member select it again.
- **Remove member** revokes the membership. Access to other organizations
  follows the membership in each of those organizations.
- **Transfer ownership** requires a target with an active membership and
  an active, verified account. The target becomes owner and the prior owner
  becomes administrator in the same transaction.
- Use **Leave organization** in **Settings** and confirm. The last active
  owner must transfer ownership before leaving or deleting their RapidAuth
  account.

The database records joins, exits, removals, suspensions, restorations, role
changes and both sides of ownership transfers in
`organization_membership_event`. The history records organization, membership,
target, previous and new state as applicable, and actor when available. It
remains queryable after a membership or account is removed.
[Membership actions](../../src/actions/manage-member.ts) ·
[History migration](../../prisma/migrations/20261129040000_organizations_member_management/migration.sql)

## Send and accept invitations

1. Select the organization as owner or administrator. Open **Invitations**
   and select **Invite someone**.
2. Enter the email address. Use **Email language for new accounts** for a
   recipient without an account. Existing accounts receive the email in
   their saved language. Select **Send invitation**.
3. The recipient signs in with the address that received the invitation.
   An existing account must be active with that address verified. A new
   recipient creates an account in RapidAuth, verifies the address and
   reopens the original invitation link.
4. On the invitation page, select **Accept invitation** and then **Open
   Organizations**. Acceptance consumes the invitation and adds a member
   role. The organization becomes available in the picker.

Invitations expire after seven days. **Invitations** lists pending invitations,
including expired invitations that can be resent. Search by email,
filter by **Status**, sort by **Sent**, and open a row for **Invitation
details**. **Resend invitation** replaces the old link and starts a new
seven-day period. **Cancel invitation** invalidates the link. If delivery
fails, the invitation remains in the list and can be resent. Organization
invitations grant workspace membership. RapidAuth's account invitations are
managed by the host. [Invitation actions](../../src/actions/manage-invitation.ts) · [Acceptance](../../src/actions/accept-invitation.ts)

## Update an existing installation

From the RapidAuth root, replace the example version with the precise tag of
the published update. The only published Organizations version covered by
this guide is `0.1.0`. Using it again on an existing `0.1.0` installation
checks the no-change path.

```bash
target_version=0.1.0
bun run plugin:update "organizations@$target_version" --dry-run
bun run plugin:update "organizations@$target_version"
bun install
bun run db:deploy
```

Review the preview before applying. The updater checks the recorded origin
and compares the installed commit, local files and the target revision.
Independent edits are preserved. When the same source lines changed locally
and upstream, review the conflict and select **Keep local file**,
**Take published file** or **Cancel update**. For conflicts in generated
routes or Prisma files, follow the CLI's affected paths and the host's
manual reconciliation instructions. Canceling the preview or update leaves
the installed version as it was.

After approval, verify the new version and commit in the lockfile and check
that existing organizations, memberships and intentional local edits are
present. Apply the migrations and rebuild the app before using the
updated build. [RapidAuth update and conflict handling](https://github.com/CodeLab614/rapidauth/blob/c1391880/docs/en/20-plugins.md#install-or-update-an-official-plugin)

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Incompatible RapidAuth version or missing version | Check the relevant version field in [Choose a compatible RapidAuth checkout](#choose-a-compatible-rapidauth-checkout) and confirm the host includes workspace support. |
| Git cannot find the release | Check the official origin, exact tag and manifest version. For this release the tag is `0.1.0`. If the error searches for `refs/tags/v0.1.0`, use a host revision with the unprefixed tag resolver. [Resolver correction](https://github.com/CodeLab614/rapidauth/pull/130) |
| Database error or missing tables | Confirm that the running app and migration command target the same PostgreSQL database. Run `bun install` to regenerate Prisma Client and `bun run db:deploy` to apply pending migrations. |
| Workspace picker missing | Check the lockfile and generated `lib/plugins/installed-workspaces.ts`. Restart the development server or rebuild the deployment with the installed files, then sign in to the dashboard. |
| Invitation email missing or link points elsewhere | Check Mailpit or Resend as configured, the sender and the public `BETTER_AUTH_URL`. Correct delivery settings, then resend the invitation. |
| Invitation can no longer be accepted | Use the active, verified account for the invited address and the newest link. Check expiry and whether the invitation was canceled or already accepted. |
| Screen or member action unavailable | Check the active workspace, your current membership role and the target's status. For a batch, every selected row must allow the same operation. |

## Develop with organization-scoped data

Use the current workspace to navigate. Derive authorization on the server
for each request from the signed-in account and its active membership in the
requested organization. Add `organizationId` to your resource model,
queries and cache keys. Validate scoped cursors and verify the behavior with
two organizations and accounts that have different membership roles.
[Resource guide and copyable notes example](organization-resources.md)

For a development revision, use a disposable plugin clone, an unprefixed
local Git tag matching `plugin.json`, and a disposable host and database.
The validation guide shows the local catalog override and the synthetic
upgrade procedure. [Test a development revision](validation-v0.1.0.md#test-a-development-revision)
