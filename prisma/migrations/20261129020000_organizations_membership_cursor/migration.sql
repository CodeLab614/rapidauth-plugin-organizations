BEGIN;

CREATE INDEX "organization_member_userId_createdAt_id_idx"
  ON "organization_member" ("userId", "createdAt", "id");
DROP INDEX "organization_member_userId_idx";

COMMIT;
