# Organization notes recipe

[English guide](../en/organization-resources.md) · [Guía en español](../es/recursos-por-organizacion.md)

Copy these files to your RapidAuth project with Organizations `0.1.0`
installed. Place the notes model in the project's Prisma schema. From
the project root, create and apply a migration for that model in a
disposable development database and regenerate Prisma Client. Map the
action result codes to your project's localized UI messages. The access
helpers use the installed Organizations source and the server-only
RapidAuth authentication flow.

## Seed two local workspaces

After creating Estudio Norte and Colectivo Central in RapidAuth, run this
SQL against your disposable database. Each slug must match the workspace
you created. The explicit note IDs make the write cases reproducible.

```sql
INSERT INTO "organization_note" ("id", "organizationId", "title", "createdAt")
SELECT fixture.id, organization.id, fixture.title, fixture.created
FROM "organization" organization
JOIN (
  VALUES
    ('estudio-norte', 'norte-2', 'Plan de Estudio Norte', CURRENT_TIMESTAMP),
    ('estudio-norte', 'norte-1', 'Archivo de Estudio Norte', CURRENT_TIMESTAMP - INTERVAL '1 hour'),
    ('colectivo-central', 'central-2', 'Plan de Colectivo Central', CURRENT_TIMESTAMP),
    ('colectivo-central', 'central-1', 'Archivo de Colectivo Central', CURRENT_TIMESTAMP - INTERVAL '1 hour')
) AS fixture(slug, id, title, created) ON fixture.slug = organization.slug;
```

Sign in and open `/api/organization-notes/<organizationId>?limit=1` in the
same browser. Use the organization ID from PostgreSQL. In your project's
form, pass `{ organizationId, noteId, title }` to
`renameOrganizationNoteAction` and map its result to feedback. Use
`norte-2` for an allowed rename as owner of Estudio Norte. Pass
`central-2` with Estudio Norte's ID to check the scope rejection.

## `prisma/organization-note.prisma`

```prisma
model OrganizationNote {
  id             String   @id @default(cuid())
  organizationId String
  title          String
  createdAt      DateTime @default(now())

  @@index([organizationId, createdAt, id])
  @@map("organization_note")
}
```

## `lib/organization-notes.ts`

```ts
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { decodeKeysetCursor, keysetFingerprint, keysetNextCursor } from '@/helpers/lists/cursor';
import { defineListing, LISTING_PAGE_LIMITS } from '@/helpers/lists/listing';
import { prisma } from '@/lib/prisma';
import {
  readOrganizationMembership,
  readWorkspaceAccount,
} from '@/plugins/organizations/src/workspaces/read-workspace';
import type { WorkspaceViewer } from '@/plugins/organizations/src/workspaces/types';

// Organization and resource identifiers are validated at the request boundary.
export const noteScopeId = z.string().trim().min(1).max(128);

// This directory has a single stable order.
export const notesListing = defineListing({
  filters: [],
  sorts: [],
  maxSorts: 0,
  page: LISTING_PAGE_LIMITS,
});

// The returned row excludes membership and session details.
interface NoteRow {
  allowed: boolean;
  id: string | null;
  title: string | null;
  createdAt: Date | null;
}

/** Checks the account and its current membership in the requested organization. */
export async function readNotesAccess(viewer: WorkspaceViewer, organizationId: string) {
  if (!(await readWorkspaceAccount(viewer))) {
    return null;
  }
  return readOrganizationMembership(viewer.user.id, organizationId);
}

/** Reads a single slice with its own membership check in the same SQL statement. */
export async function readOrganizationNotesPage(
  viewer: WorkspaceViewer,
  organizationId: string,
  { cursor, limit }: z.output<typeof notesListing.querySchema>,
) {
  const fingerprint = keysetFingerprint([
    'organization-notes',
    viewer.user.id,
    organizationId,
    'createdAt:desc,id:desc',
  ]);
  const position = cursor ? decodeKeysetCursor(cursor, fingerprint, ['date', 'string']) : null;
  const boundary = position
    ? Prisma.sql`AND (n."createdAt", n.id) < (${new Date(String(position[0]))}, ${String(position[1])})`
    : Prisma.empty;

  const records = await prisma.$queryRaw<NoteRow[]>`
    WITH access AS (
      SELECT EXISTS (
        SELECT 1
        FROM "organization_member" m
        JOIN "user" u ON u.id = m."userId"
        JOIN "session" s ON s."userId" = u.id
        WHERE m."organizationId" = ${organizationId}
          AND u.id = ${viewer.user.id}
          AND u.status = 'active'
          AND s.id = ${viewer.session.id}
          AND s."expiresAt" > (CURRENT_TIMESTAMP AT TIME ZONE 'UTC')
          AND m."suspendedAt" IS NULL
          AND m.role IN ('owner', 'admin', 'member')
      ) AS allowed
    )
    SELECT access.allowed, notes.id, notes.title, notes."createdAt"
    FROM access
    LEFT JOIN LATERAL (
      SELECT n.id, n.title, n."createdAt"
      FROM "organization_note" n
      WHERE access.allowed AND n."organizationId" = ${organizationId}
        ${boundary}
      ORDER BY n."createdAt" DESC, n.id DESC
      LIMIT ${limit + 1}
    ) notes ON true
    ORDER BY notes."createdAt" DESC, notes.id DESC
  `;
  if (!records[0]?.allowed) {
    return null;
  }
  const rows = records.flatMap(({ id, title, createdAt }) =>
    id !== null && title !== null && createdAt !== null ? [{ id, title, createdAt }] : [],
  );
  return {
    rows: rows.slice(0, limit).map(({ id, title, createdAt }) => ({
      id,
      title,
      createdAt: createdAt.toISOString(),
    })),
    nextCursor: keysetNextCursor(
      rows,
      limit,
      ({ id, createdAt }) => [createdAt.toISOString(), id],
      fingerprint,
    ),
    limit,
  };
}
```

## `app/api/organization-notes/[organizationId]/route.ts`

```ts
import type { NextRequest } from 'next/server';
import {
  listRouteError,
  listRouteJson,
  parseListQuery,
  requireListAccess,
} from '@/helpers/lists/route';
import {
  noteScopeId,
  notesListing,
  readNotesAccess,
  readOrganizationNotesPage,
} from '@/lib/organization-notes';

/** Returns organization notes only to a current member of that organization. */
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ organizationId: string }> },
): Promise<Response> {
  const scope = noteScopeId.safeParse((await context.params).organizationId);
  const query = parseListQuery(request.nextUrl.searchParams, notesListing.querySchema);
  if (!scope.success || !query.success) {
    return listRouteError('INVALID_QUERY', 400);
  }

  const result = await requireListAccess({ access: 'user' }, async (session) => {
    if (!(await readNotesAccess(session, scope.data))) {
      return listRouteError('FORBIDDEN', 403);
    }
    const page = await readOrganizationNotesPage(session, scope.data, query.data);
    return page ? listRouteJson(page) : listRouteError('FORBIDDEN', 403);
  });
  return result instanceof Response ? result : result.data;
}
```

## `actions/organization-notes/rename-organization-note.ts`

```ts
'use server';

import { z } from 'zod';
import { getSession } from '@/lib/auth';
import { noteScopeId } from '@/lib/organization-notes';
import { prisma } from '@/lib/prisma';
import { reportError } from '@/lib/report-error';
import {
  lockOrganization,
  lockWorkspaceAccount,
  lockWorkspaceRole,
} from '@/plugins/organizations/src/workspaces/lock-workspace';

// The project maps these result codes to its own message catalog.
type NoteResult =
  | { response: 'success'; message: 'RENAMED'; data: { organizationId: string } }
  | {
      response: 'error';
      message: 'UNAUTHORIZED' | 'INVALID_INPUT' | 'DENIED' | 'FAILED';
      data: null;
    };

// Only the note identity, organization and new title can change.
const renameNote = z.strictObject({
  organizationId: noteScopeId,
  noteId: noteScopeId,
  title: z.string().trim().min(1).max(120),
});

/** Allows a manager to rename a note scoped to the same current organization. */
export async function renameOrganizationNoteAction(input: unknown): Promise<NoteResult> {
  try {
    const session = await getSession();
    if (!session) {
      return { response: 'error', message: 'UNAUTHORIZED', data: null };
    }
    const parsed = renameNote.safeParse(input);
    if (!parsed.success) {
      return { response: 'error', message: 'INVALID_INPUT', data: null };
    }
    const { organizationId, noteId, title } = parsed.data;
    const updated = await prisma.$transaction(async (tx) => {
      if (!(await lockWorkspaceAccount(session, tx))) {
        return false;
      }
      if (!(await lockOrganization(tx, organizationId))) {
        return false;
      }
      const role = await lockWorkspaceRole(session.user.id, organizationId, tx);
      if (role !== 'owner' && role !== 'admin') {
        return false;
      }
      const { count } = await tx.organizationNote.updateMany({
        where: { id: noteId, organizationId },
        data: { title },
      });
      return count === 1;
    });
    return updated
      ? { response: 'success', message: 'RENAMED', data: { organizationId } }
      : { response: 'error', message: 'DENIED', data: null };
  } catch (error) {
    reportError(error, { area: 'organization-notes.rename' });
    return { response: 'error', message: 'FAILED', data: null };
  }
}
```
