BEGIN;

ALTER TABLE "organization_member" ADD COLUMN "suspendedAt" TIMESTAMP(3);

CREATE INDEX "organization_member_organizationId_createdAt_id_idx"
  ON "organization_member" ("organizationId", "createdAt", "id");

CREATE TABLE "organization_membership_event" (
  "id" BIGSERIAL NOT NULL,
  "organizationId" TEXT NOT NULL,
  "actorUserId" TEXT,
  "targetUserId" TEXT NOT NULL,
  "memberId" TEXT NOT NULL,
  "action" TEXT NOT NULL,
  "previousRole" TEXT,
  "newRole" TEXT,
  "previousSuspended" BOOLEAN,
  "newSuspended" BOOLEAN,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "organization_membership_event_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "organization_membership_event_organizationId_fkey"
    FOREIGN KEY ("organizationId") REFERENCES "organization" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "organization_membership_event_organizationId_createdAt_id_idx"
  ON "organization_membership_event" ("organizationId", "createdAt", "id");

-- Protect memberships removed by the host's account deletion as well as plugin actions.
CREATE FUNCTION organization_guard_last_owner() RETURNS trigger
LANGUAGE plpgsql AS $guard$
BEGIN
  IF OLD.role = 'owner' AND OLD."suspendedAt" IS NULL THEN
    IF TG_OP = 'UPDATE' THEN
      IF NEW.role = 'owner' AND NEW."suspendedAt" IS NULL
        AND NEW."organizationId" = OLD."organizationId" THEN
        RETURN NEW;
      END IF;
    END IF;

    -- Serialize owner changes, including transactions using an earlier snapshot.
    UPDATE "organization" SET name = name WHERE id = OLD."organizationId";
    IF FOUND AND NOT EXISTS (
      SELECT 1 FROM "organization_member"
      WHERE "organizationId" = OLD."organizationId" AND id <> OLD.id
        AND role = 'owner' AND "suspendedAt" IS NULL
    ) THEN
      RAISE EXCEPTION 'Transfer organization ownership before removing the last owner'
        USING ERRCODE = '23514', CONSTRAINT = 'organization_requires_owner';
    END IF;
  END IF;

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END
$guard$;

CREATE TRIGGER organization_guard_last_owner
  BEFORE DELETE OR UPDATE OF role, "suspendedAt", "organizationId"
  ON "organization_member" FOR EACH ROW EXECUTE FUNCTION organization_guard_last_owner();

-- Keep snapshots of participant IDs so membership or account removal retains its audit entry.
CREATE FUNCTION organization_record_membership_event() RETURNS trigger
LANGUAGE plpgsql AS $audit$
DECLARE
  actor_id TEXT := NULLIF(current_setting('rapidauth.organization_actor', true), '');
  operation TEXT := NULLIF(current_setting('rapidauth.organization_operation', true), '');
  event_action TEXT;
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO "organization_membership_event"
      ("organizationId", "actorUserId", "targetUserId", "memberId", "action", "newRole", "newSuspended")
    VALUES (NEW."organizationId", COALESCE(actor_id, NEW."userId"), NEW."userId",
      NEW.id, 'joined', NEW.role, NEW."suspendedAt" IS NOT NULL);
  ELSIF TG_OP = 'DELETE' THEN
    IF EXISTS (SELECT 1 FROM "organization" WHERE id = OLD."organizationId") THEN
      INSERT INTO "organization_membership_event"
        ("organizationId", "actorUserId", "targetUserId", "memberId", "action", "previousRole", "previousSuspended")
      VALUES (OLD."organizationId", actor_id, OLD."userId", OLD.id,
        CASE WHEN operation = 'leave' THEN 'left' ELSE 'removed' END,
        OLD.role, OLD."suspendedAt" IS NOT NULL);
    END IF;
  ELSIF OLD.role IS DISTINCT FROM NEW.role OR (OLD."suspendedAt" IS NULL) <> (NEW."suspendedAt" IS NULL) THEN
    event_action := CASE
      WHEN operation = 'transfer' THEN 'ownership_transferred'
      WHEN OLD.role IS DISTINCT FROM NEW.role THEN 'role_changed'
      WHEN NEW."suspendedAt" IS NOT NULL THEN 'suspended'
      ELSE 'restored'
    END;
    INSERT INTO "organization_membership_event"
      ("organizationId", "actorUserId", "targetUserId", "memberId", "action",
        "previousRole", "newRole", "previousSuspended", "newSuspended")
    VALUES (NEW."organizationId", actor_id, NEW."userId", NEW.id, event_action,
      OLD.role, NEW.role, OLD."suspendedAt" IS NOT NULL, NEW."suspendedAt" IS NOT NULL);
  END IF;
  RETURN NULL;
END
$audit$;

CREATE TRIGGER organization_record_membership_event
  AFTER INSERT OR UPDATE OF role, "suspendedAt" OR DELETE
  ON "organization_member" FOR EACH ROW EXECUTE FUNCTION organization_record_membership_event();

COMMIT;
