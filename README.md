# RapidAuth Organizations

A free, MIT-licensed plugin that lets a signed-in user with an active account
and verified email create an organization from the RapidAuth dashboard. The
creator becomes its first owner. Members can switch workspaces, and owners or
administrators can rename their organization. The dashboard page and its
feedback support English and Spanish.

## Install

Version `0.1.0` supports RapidAuth `2.11.x` with Better Auth `1.7.15`.
The official install commands apply when the `v0.1.0` tag is published. To
test a development revision, use the local installation instructions below.

From the RapidAuth project, preview the install and review the proposed
files and schema. After applying it, install dependencies and deploy the
migration to the configured PostgreSQL database.

```bash
bun run plugin:install organizations@0.1.0 --dry-run
bun run plugin:install organizations@0.1.0
bun install
bun run db:deploy
```

The host's `bun install` generates the Prisma client. The plugin uses the
existing RapidAuth database and authentication settings.

## Create an organization

1. Sign in with an active, email-verified account.
2. Open **Organizations** in the dashboard menu.
3. Enter a name and a unique identifier (slug), such as `acme-studio`.
   The identifier uses lowercase letters, digits and single hyphens
   between groups.
4. Select **Create organization**. The confirmation displays the saved
   name and identifier.

The organization and its first membership are written in one transaction.
The membership grants `owner` for the new organization. The session keeps
its current active organization.

## Switch workspaces and rename an organization

Open **Organizations** in the dashboard and select **Switch workspace**.
Choose **Personal workspace** or one of your organizations. The choice stays
with your current session when you reload. If you lose access to a selected
organization, the page shows your personal workspace and clears the expired selection.

The active organization displays your role there. Owners and administrators
can edit its name. Members can switch to the organization and view its
workspace. The account's RapidAuth role is independent of these permissions.

Better Auth persists the selection through a server action. The server checks
the authenticated account and the membership in the requested organization
before switching or renaming. The write holds the session and membership so a
concurrent permission change cannot pass an earlier check. A rename sends the exact organization ID and
the new name to Better Auth. The identifier stays the same. The membership
directory is paginated and its cache belongs to the signed-in account.
Current workspace details are read from the server for the selected
organization and its current membership.

## Invite people to an organization

Owners and administrators open **Organizations**, select their workspace,
then open **Invitations**. Enter the recipient's email address. For an
address without an account, choose the language of the email. An existing
account receives the message in its saved language. Each accepted invitation
grants the member role.

Use the row menu to resend or cancel a pending invitation. A resend replaces
the old link and starts a new seven-day period. A delivery error leaves the
invitation in the list so you can resend it.

Recipients sign in with the email address that received the link. A new
recipient uses RapidAuth's registration and verification screens, then
returns to the original link to accept. Acceptance consumes the invitation,
adds the membership and selects the organization for the current session in
one transaction. An account needs to be active and have the matching email
verified.

The plugin uses the host sender and public origin. RapidAuth selects Resend
when `RESEND_API_KEY` is configured and uses the configured local SMTP
address otherwise. The organization invitation email is separate from
RapidAuth's account setup invitation. For local tests, use a disposable
database and a local inbox.

## Test a development revision

Use a disposable RapidAuth checkout at a compatible version and a disposable
PostgreSQL database. Follow the local installation procedure in the RapidAuth
plugin development guide at `docs/en/21-plugin-development.md` or
`docs/es/21-desarrollo-de-plugins.md`.

1. In a disposable copy of the plugin, tag the revision to test as local
   `v0.1.0`. The tag and version in `plugin.json` must match.
2. In the disposable RapidAuth checkout, point the `organizations` entry in
   `scripts/plugins/official-sources.json` to the plugin copy using its
   absolute `file://` URL.
3. Run the installation commands above, then run the checks from the RapidAuth
   checkout.

```bash
bun run typecheck
bun run test plugins/organizations
```

Open `/dashboard/extensions/organizations` from a local session and try a
valid creation, an invalid identifier and a duplicate identifier. Check that
a successful creation has one matching row in `organization_member` with
the creator's user ID and the `owner` role. A rejected creation leaves the
database without a new organization.

For the workspace checks, use a test account with the owner role in one
organization and the member role in another. Switch between both and your
personal workspace, then reload. Switch to the owned organization and rename
it. The member workspace shows its own name and role. To verify removal, delete
the test account's active membership in the disposable database and reload.
The page returns to the personal workspace and the organization disappears
from the selector.

For invitations, test with an organization owner, a verified recipient,
and a mailbox for a recipient without an account. Send one invitation to each.
Confirm the existing recipient can accept after signing in, and the new
recipient can register, verify their email and reopen the link. Resend and
cancel pending invitations to confirm the previous URLs are rejected.
In the local database, verify the accepted invitation has one matching
membership for the recipient.

## Source files

| File                                                                                                          | Purpose                                                                                          |
| ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| [Manifest](plugin.json)                                                                                       | Declares the version range, dependencies and installation contributions.                         |
| [Dashboard page](src/page.tsx)                                                                                | Loads the request locale and renders the creation form.                                          |
| [Creation form](src/components/create-organization-form.tsx)                                                  | Collects the name and slug and displays feedback.                                                |
| [Input schema](src/organization-schema.ts)                                                                    | Shares validation between the form and server action.                                            |
| [Server action](src/actions/create-organization.ts)                                                           | Checks the session and account eligibility, validates inputs and runs creation in a transaction. |
| [Better Auth factory](src/auth.ts)                                                                            | Registers the models and configures the owner role.                                              |
| [Workspace actions](src/actions/workspace.ts)                                                                 | Persist the selected workspace and rename an organization after checking its role.               |
| [Membership endpoint](src/api/memberships.ts)                                                                 | Returns cursor pages for the authenticated account with private, uncached HTTP responses.        |
| [Workspace reads](src/workspaces/read-workspace.ts)                                                           | Resolve the current session and verify the requested membership.                                 |
| [Membership cursor migration](prisma/migrations/20261129020000_organizations_membership_cursor/migration.sql) | Indexes the membership directory by account, date and ID.                                        |
| [Invitation management](src/actions/manage-invitation.ts)                                                     | Checks the manager role, issues or invalidates the link, and sends committed invitations.        |
| [Invitation acceptance](src/actions/accept-invitation.ts)                                                     | Verifies the signed-in recipient and atomically consumes the link and creates the membership.    |
| [Invitation delivery](src/invitations/send-invitation.ts)                                                     | Renders the recipient-language email and uses configured Resend or local SMTP delivery.          |
| [Invitation migration](prisma/migrations/20261129030000_organizations_invitation_locale_cursor/migration.sql) | Stores the delivery language and indexes the pending directory.                                  |
| [Prisma fragment](prisma/schema.prisma)                                                                       | Declares the tables and relations.                                                               |
| [Initial migration](prisma/migrations/20261128210000_organizations_init/migration.sql)                        | Applies the schema additions to PostgreSQL.                                                      |
| [English messages](messages/en.json) and [Spanish messages](messages/es.json)                                 | Provide dashboard and form copy.                                                                 |

Read the architecture decision for the permission and data model.
[English](docs/adr/en/0001-organization-isolation-and-permissions.md) ·
[Español](docs/adr/es/0001-aislamiento-y-permisos-por-organizacion.md)
