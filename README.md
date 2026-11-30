# RapidAuth Organizations

[English guide](docs/en/organizations-guide.md) · [Guía en español](docs/es/guia-de-organizaciones.md)

Organizations is a free, MIT-licensed plugin for shared workspaces in the
RapidAuth dashboard. Each organization has its own members, invitations and
roles. The dashboard supports English and Spanish.

## Quick start

Run these commands from the root of a compatible RapidAuth project with its
PostgreSQL database configured. Organizations `0.1.0` supports RapidAuth
`>=2.12.0 <3.0.0`. The public installation was verified with
`2.12.0-rc.2` in a template checkout. The installation guide explains how
to choose the host revision and set up the database and local email.

```bash
bun install
bun run plugin:install organizations@0.1.0 --dry-run
bun run plugin:install organizations@0.1.0
bun install
bun run db:deploy
```

Review the preview and confirm **Apply this plugin preview?** for the
installation. The second `bun install` installs the plugin dependencies and
regenerates Prisma Client. `db:deploy` applies the pending migrations.

Start RapidAuth, sign in with an active account and verified email, and open
the workspace picker below the dashboard logo. Choose **Create organization**
and then select the new organization in the picker. Your account becomes its
first owner.

The [GitHub release](https://github.com/CodeLab614/rapidauth-plugin-organizations/releases/tag/0.1.0)
has the Git tag `0.1.0` and the release title `v0.1.0`. The installer
resolves the Git tag and records its commit in `.setup/plugins.lock.json`.

## Documentation

| Topic | English | Español |
| --- | --- | --- |
| Installation, setup, daily use, roles, updates, and troubleshooting | [Organizations guide](docs/en/organizations-guide.md) | [Guía de Organizaciones](docs/es/guia-de-organizaciones.md) |
| Verification from a clean checkout and testing a local revision | [Release validation](docs/en/validation-v0.1.0.md) | [Validación de la versión](docs/es/validacion-v0.1.0.md) |
| Developing features with organization-scoped data | [Organization resources](docs/en/organization-resources.md) | [Recursos por organización](docs/es/recursos-por-organizacion.md) |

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
| [Member dashboard](src/members-dashboard-page.tsx)                                                                | Hydrates a private, cursor-paginated directory for owners and administrators.                             |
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
