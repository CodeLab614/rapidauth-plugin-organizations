# 0001 — Organization isolation and permissions

**Date:** 2026-11-28
**Status:** proposed
**Issue:** #116
**Supersedes:** —
**Superseded by:** —

## Context

A RapidAuth account can belong to several organizations. Each organization needs its own roles, and creation must leave it with an owner even when a database write fails.

## Decision

Better Auth stores organization roles on memberships. Each membership belongs to one organization and one account. The host's global roles continue to govern host permissions. Organization operations must check the caller's membership and role for the target `organizationId` on the server.

The creation action requires a session, then checks in the transaction that the account is active and has a verified email. Better Auth assigns `owner` to the creator. The action runs both writes in one Prisma transaction and preserves the session's current active organization.

A suspended membership retains its role. Workspace selection, workspace
reads and mutations, and invitation management require an unsuspended
membership. Owner and administrator capabilities depend on the role in the
requested organization.

An owner can transfer ownership to an active, verified account with an
unsuspended membership. The action promotes the recipient, demotes the former
owner to administrator, and records both changes in one transaction.
PostgreSQL serializes removals of owner memberships and rejects removal of the
last owner, including through account deletion. The plugin wraps Better Auth's
session, credential and user deletion operations in one transaction so a
rejection rolls back all three.

## Discarded alternatives

A global organization role would grant permissions across every organization. A separate role system would duplicate Better Auth's membership and permission checks. Separate transactions could leave an ownerless organization if the membership write failed.

## Consequences

The plugin adds organization, membership and invitation tables, plus a nullable active organization on sessions. Slugs are unique, and an account has at most one membership per organization. Apply the plugin migration before accepting creation requests.

PostgreSQL records membership changes in the same transaction as the write.
The history retains actor and target IDs after the account or membership is
gone. Recording starts when the migration runs.

## Revisit if

Revisit when a Better Auth upgrade changes organization permissions or supports atomic creation through its public API by default.

## Future improvements

Check the account and its active membership in the requested organization for each new operation.

## References

- [Organizations plan, RapidAuth #116](https://github.com/CodeLab614/rapidauth/issues/116)
- [Better Auth organization plugin](https://better-auth.com/docs/plugins/organization)
