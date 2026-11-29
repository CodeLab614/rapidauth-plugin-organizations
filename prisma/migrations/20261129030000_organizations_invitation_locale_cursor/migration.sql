BEGIN;

ALTER TABLE "organization_invitation" ADD COLUMN "locale" TEXT;

CREATE INDEX "organization_invitation_organizationId_status_createdAt_id_idx"
  ON "organization_invitation" ("organizationId", "status", "createdAt", "id");
DROP INDEX "organization_invitation_organizationId_idx";

COMMIT;
