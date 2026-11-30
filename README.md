# RapidAuth Organizations

A free, MIT-licensed plugin that lets a signed-in user with an active account
and verified email create an organization from the RapidAuth dashboard. The
creator becomes its first owner. Members can switch workspaces, and owners or
administrators can rename their organization and manage its memberships. The
dashboard supports English and Spanish.

## Install

Version `0.1.0` supports RapidAuth `>=2.12.0 <3.0.0` with Better Auth
`1.7.15`. The release validation uses RapidAuth `2.12.0` and PostgreSQL.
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
2. Open the workspace picker below the dashboard logo and select
   **Create organization**.
3. Enter a name and review the suggested identifier. You can edit it
   using lowercase letters, digits and single hyphens between groups.
4. Select **Create organization** in the dialog. The new workspace
   becomes available in the picker.

The organization and its first membership are written in one transaction.
The membership grants `owner` for the new organization. The session keeps
its current active organization.

## Switch workspaces and rename an organization

Choose **Personal workspace** or an organization from the picker below the
dashboard logo. Your selection stays with the current session when you reload.
If you lose access to the selected organization, the dashboard returns to your
personal workspace and clears the expired selection.

The sidebar and the active workspace overview reflect your membership role.
Owners and administrators can open **Members**, **Invitations** and **Settings**.
Their **Home** shows active members, pending invitations, suspended
memberships, the active team by role, and the four most recent active members.
Basic members see **Home** and **Settings**. Settings shows the organization
identifier and your membership role. Owners and administrators can save or
discard changes to the name. Leaving requires confirmation, and the last
active owner must transfer ownership before leaving. The account's RapidAuth
role is independent of these permissions.

Better Auth persists the selection through a server action. The server checks
the authenticated account and the membership in the requested organization
before switching or renaming. The write holds the session and membership so a
concurrent permission change cannot pass an earlier check. A rename sends the exact organization ID and
the new name to Better Auth. The identifier stays the same. The membership
directory is paginated and its cache belongs to the signed-in account.
Current workspace details are read from the server for the selected
organization and its current membership.

## Invite people to an organization

Owners and administrators select their workspace from the sidebar picker,
then open **Invitations** and select **Invite someone** to open the dialog.
Enter the recipient's email address. For an
address without an account, choose the language of the email. An existing
account receives the message in its saved language. Each accepted invitation
grants the member role.

Search by email, filter by status or sort by send date using the **Sent**
column. Open a row to see its dates and resend or cancel the invitation.
A resend replaces the old link and starts a new seven-day period. A delivery
error leaves the invitation in the list so you can resend it.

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

## Manage members and ownership

Select an organization from the workspace picker, then open **Members**.
Owners and administrators can search by name or email, filter by role and
membership status, and sort by date with the **Joined** column header.
The directory starts with the oldest memberships and keeps the filters and
sort in the URL. Select one row to see its actions or select up to 25 rows
and open **Actions** to change roles, suspend access,
restore access or revoke memberships. An action is available when the manager
can apply it to the entire selection. **Assign role** opens a dialog to
choose the new role. Each batch runs in one transaction.
Select an individual membership to transfer ownership. Use **Invite someone**
to open invitations, or use **Settings** to leave the organization.

| Operation                                      | Owner                      | Administrator | Member |
| ---------------------------------------------- | -------------------------- | ------------- | ------ |
| View the member directory                      | Yes                        | Yes           |        |
| Change a role between administrator and member | Yes                        |               |        |
| Suspend, restore or remove another membership  | Administrators and members | Members       |        |
| Transfer ownership to another eligible member  | Yes                        |               |        |
| Leave the organization                         | If another owner remains   | Yes           | Yes    |

Every request checks the signed-in account's active membership and role in
the requested organization. A suspension keeps the membership and role and
blocks access to that organization, including switching to it and using its
invitations. Restoration takes effect when the member reopens the workspace.
Removal deletes the membership. Access to other organizations continues under
their own memberships.

The receiving account must be active and verified, with an active membership
in the same organization. Transfer saves the new owner and gives the previous
owner the administrator role in one transaction. Transfer ownership before
the last owner leaves or deletes their RapidAuth account. PostgreSQL enforces
this rule for account deletions, including deletions from the RapidAuth admin
panel.

### Membership history

PostgreSQL records joins, departures, removals, suspensions, restorations,
role changes and both role changes in a transfer in
`organization_membership_event`. Each event includes the organization,
target and membership IDs, the previous and new state where applicable, and
the actor ID when the operation identifies one. The history begins when the
migration is applied and retains entries after a membership or account is
removed. The database supports reviewing the events for a specific
organization in creation order.

## Add organization-scoped resources

Use an organization ID on each resource and check the current membership
when reading or changing it. The guides cover the data model, server
authorization, cursor pagination and the cases to test.

[English guide](docs/en/organization-resources.md) ·
[Guía en español](docs/es/recursos-por-organizacion.md)

## Update an installed plugin

From the RapidAuth checkout, preview the newer release and then apply it.
Review conflicts when the project and the release both changed an
installed file. The installer compares the installed commit, current local
files and the target version. It checks the origin against the installed
lock before resolving the update.

```bash
bun run plugin:update organizations@0.1.0 --dry-run
bun run plugin:update organizations@0.1.0
bun install
bun run db:deploy
```

The commands use `0.1.0` as the target for the local validation of this
release. Use the published target version for later updates. Verify a
public installation in a clean host after publishing its tag.

[Release validation](docs/en/validation-v0.1.0.md) ·
[Validación de la versión](docs/es/validacion-v0.1.0.md)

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

Sign in and open the workspace picker below the dashboard logo. Use the
creation dialog to try a valid creation, an invalid identifier and a
duplicate identifier. Check that
a successful creation has one matching row in `organization_member` with
the creator's user ID and the `owner` role. A rejected creation leaves the
database without a new organization.

For the workspace checks, use a test account with the owner role in one
organization and the member role in another. Switch between both and your
personal workspace, then reload. Check the loading skeletons while switching.
Switch to the owned organization and rename it in **Settings**. The member
workspace shows its own name and role. To verify removal, delete
the test account's active non-owner membership in the disposable database and reload.
The page returns to the personal workspace and the organization disappears
from the selector.

For invitations, test with an organization owner, a verified recipient,
and a mailbox for a recipient without an account. Send one invitation to each.
Confirm the existing recipient can accept after signing in, and the new
recipient can register, verify their email and reopen the link. Resend and
cancel pending invitations to confirm the previous URLs are rejected.
In the local database, verify the accepted invitation has one matching
membership for the recipient.

For member management, use an owner, administrator, member and a separate
RapidAuth administrator without membership. Suspend and restore the member
with the organization administrator, then verify that the member can still use
a second organization. Check that a basic member can leave and that an
unrelated administrator cannot view the directory. Transfer ownership and
confirm both resulting roles and both audit entries. Before the transfer,
verify that the only owner cannot leave or delete their RapidAuth account.

## Source files

| File                                                                                                              | Purpose                                                                                                   |
| ----------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| [Manifest](plugin.json)                                                                                           | Declares the version range, dependencies and installation contributions.                                  |
| [Dashboard integration](src/dashboard-workspace.tsx)                                                              | Mounts the workspace picker and supplies navigation for the active role.                                  |
| [Dashboard page](src/page.tsx)                                                                                    | Shows the current organization and the actions available to the member.                                   |
| [Settings page](src/settings-dashboard-page.tsx)                                                                  | Shows rename and leave controls after checking the membership.                                            |
| [Creation form](src/components/create-organization-form.tsx)                                                      | Collects the name and slug and displays feedback.                                                         |
| [Input schema](src/organization-schema.ts)                                                                        | Shares validation between the form and server action.                                                     |
| [Server action](src/actions/create-organization.ts)                                                               | Checks the session and account eligibility, validates inputs and runs creation in a transaction.          |
| [Better Auth factory](src/auth.ts)                                                                                | Registers the models and configures the owner role.                                                       |
| [Workspace actions](src/actions/workspace.ts)                                                                     | Persist the selected workspace and rename an organization after checking its role.                        |
| [Membership endpoint](src/api/memberships.ts)                                                                     | Returns cursor pages for the authenticated account with private, uncached HTTP responses.                 |
| [Workspace reads](src/workspaces/read-workspace.ts)                                                               | Resolve the current session and verify the requested membership.                                          |
| [Membership cursor migration](prisma/migrations/20261129020000_organizations_membership_cursor/migration.sql)     | Indexes the membership directory by account, date and ID.                                                 |
| [Invitation management](src/actions/manage-invitation.ts)                                                         | Checks the manager role, issues or invalidates the link, and sends committed invitations.                 |
| [Invitation acceptance](src/actions/accept-invitation.ts)                                                         | Verifies the signed-in recipient and atomically consumes the link and creates the membership.             |
| [Invitation delivery](src/invitations/send-invitation.ts)                                                         | Renders the recipient-language email and uses configured Resend or local SMTP delivery.                   |
| [Invitation migration](prisma/migrations/20261129030000_organizations_invitation_locale_cursor/migration.sql)     | Stores the delivery language and indexes the pending directory.                                           |
| [Member dashboard](src/members-dashboard-page.tsx)                                                                | Hydrates a private, cursor-paginated directory for owners and administrators and shows the leave control. |
| [Membership management](src/actions/manage-member.ts)                                                             | Secures and applies role, status, removal, exit and transfer operations.                                  |
| [Membership policy](src/members/policy.ts)                                                                        | Shares the organization-scoped permission matrix between the action and the row menu.                     |
| [Account deletion hook](src/members/atomic-account-deletion.ts)                                                   | Rolls back sessions, credentials and account deletion together when the database rejects the deletion.    |
| [Membership management migration](prisma/migrations/20261129040000_organizations_member_management/migration.sql) | Adds suspension, the directory index, last-owner protection and transactional membership history.         |
| [Prisma fragment](prisma/schema.prisma)                                                                           | Declares the tables and relations.                                                                        |
| [Initial migration](prisma/migrations/20261128210000_organizations_init/migration.sql)                            | Applies the schema additions to PostgreSQL.                                                               |
| [English messages](messages/en.json) and [Spanish messages](messages/es.json)                                     | Provide dashboard and form copy.                                                                          |

Read the architecture decision for the permission and data model.
[English](docs/adr/en/0001-organization-isolation-and-permissions.md) ·
[Español](docs/adr/es/0001-aislamiento-y-permisos-por-organizacion.md)
