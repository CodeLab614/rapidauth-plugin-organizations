# RapidAuth Organizations

A free, MIT-licensed plugin that lets a signed-in user with an active account
and verified email create an organization from the RapidAuth dashboard. The
creator becomes its first owner. The dashboard page and its feedback support
English and Spanish.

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

## Source files

| File                                                                                   | Purpose                                                                                          |
| -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| [Manifest](plugin.json)                                                                | Declares the version range, dependencies and installation contributions.                         |
| [Dashboard page](src/page.tsx)                                                         | Loads the request locale and renders the creation form.                                          |
| [Creation form](src/components/create-organization-form.tsx)                           | Collects the name and slug and displays feedback.                                                |
| [Input schema](src/organization-schema.ts)                                             | Shares validation between the form and server action.                                            |
| [Server action](src/actions/create-organization.ts)                                    | Checks the session and account eligibility, validates inputs and runs creation in a transaction. |
| [Better Auth factory](src/auth.ts)                                                     | Registers the models and configures the owner role.                                              |
| [Prisma fragment](prisma/schema.prisma)                                                | Declares the tables and relations.                                                               |
| [Initial migration](prisma/migrations/20261128210000_organizations_init/migration.sql) | Applies the schema additions to PostgreSQL.                                                      |
| [English messages](messages/en.json) and [Spanish messages](messages/es.json)          | Provide dashboard and form copy.                                                                 |

Read the architecture decision for the permission and data model.
[English](docs/adr/en/0001-organization-isolation-and-permissions.md) ·
[Español](docs/adr/es/0001-aislamiento-y-permisos-por-organizacion.md)
