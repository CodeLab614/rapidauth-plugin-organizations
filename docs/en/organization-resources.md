# Associate resources with an organization

[Español](../es/recursos-por-organizacion.md) · [Organizations guide](organizations-guide.md)

This example stores shared notes. An account can edit notes in an
organization where it is an owner or administrator and read notes in
another where it holds the member role. Each request checks the current
membership in the requested organization.

## Store the resource scope

Add a required `organizationId` to the model that owns the resource and
include it in the listing index. The example stores a string and validates
the organization on the server. The application owns the reference
integrity and note retention. Put the model in your project's Prisma schema
and apply its migration using the host's development process. Keep the
Organizations fragment managed by the installer so it remains available
for plugin updates. [RapidAuth database migrations](https://github.com/CodeLab614/rapidauth/blob/c1391880/docs/en/00-manual-setup.md#database-migrations)

On creation, authenticate the session, lock the requested organization
and verify the membership and role in the same transaction as the write.
Store that ID in the row. Define the resource retention policy in the
project if you later enable organization deletion.

## Enforce the scope on the server

| Current membership in the requested organization | Read | Rename |
| ------------------------------------------------ | ---- | ------ |
| Owner or administrator                           | Yes  | Yes    |
| Member                                           | Yes  | —      |
| Suspended, revoked or absent                     | —    | —      |

- **Reads.** Use the requested ID and the signed-in account ID. The query
  checks the current session and membership. For a single resource, add
  its row ID to the same filter.
- **Lists.** A cursor belongs to one account, organization, order and
  query. Use the RapidAuth helpers to validate it and fetch `limit + 1`
  rows. Include the account and organization in the cache key. Include
  any filters in both the fingerprint and the key. Respond with
  `Cache-Control: private, no-store`.
- **Writes.** Validate input and check permissions again in a server
  action. Lock the session and account, then the organization and finally
  the membership in the same transaction. Filter writes by both resource
  and organization ID. A write affecting zero rows returns the same
  result as a permission denial.
- **Dashboard.** Workspace selection helps navigation. Each read and
  action derives authorization from current membership even when the
  selection provided the ID. Hydrate the first page from the shared query
  and continue with `useCursorQuery`. Invalidate the organization-specific
  key after a write. Clear the visible list if access is denied.

The [copyable recipe](../examples/organization-notes.md) includes the
model, the read, the GET route and the rename action. It imports helpers
by file from the installed **0.1.0** plugin. Verify the imports when you
update the plugin. Use the pattern in your project or a plugin that
requires an existing Organizations installation.

## Verify the behavior

1. Use an account that owns Estudio Norte and is a member of Colectivo
   Central. Create at least two notes in each workspace. Switch the
   active workspace and check read and write access by role.
2. Request a slice with `limit=1` and follow its cursor. Reuse that cursor
   from a different organization or account that can read the requested
   list and check that it returns `400`.
3. Attempt to rename a Colectivo Central note while specifying Estudio
   Norte. The action denies the change and the title stays the same.
4. Suspend the membership in one workspace and check the next read fails,
   then restore access. Revoke it and check again. The account retains its
   permissions in the other workspace.

[Isolation and permissions decision](../adr/en/0001-organization-isolation-and-permissions.md)
