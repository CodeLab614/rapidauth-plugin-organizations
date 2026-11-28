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

## Discarded alternatives

A global organization role would grant permissions across every organization. A separate role system would duplicate Better Auth's membership and permission checks. Separate transactions could leave an ownerless organization if the membership write failed.

## Consequences

The plugin adds organization, membership and invitation tables, plus a nullable active organization on sessions. Slugs are unique, and an account has at most one membership per organization. Apply the plugin migration before accepting creation requests.

## Revisit if

Revisit when a Better Auth upgrade changes organization permissions or supports atomic creation through its public API by default.

## Future improvements

Add organization selection, invitations and membership management in their own blocks. Check membership for the requested organization in each new operation.

## References

- [Organizations plan, RapidAuth #116](https://github.com/CodeLab614/rapidauth/issues/116)
- [Better Auth organization plugin](https://better-auth.com/docs/plugins/organization)
