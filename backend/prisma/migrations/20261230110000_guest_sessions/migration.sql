BEGIN;
ALTER TABLE "users" ADD COLUMN "guestExpiresAt" TIMESTAMP(3);
CREATE INDEX "users_guestExpiresAt_idx" ON "users"("guestExpiresAt");

ALTER TABLE "Concert" ADD COLUMN "guestScope" INTEGER NOT NULL DEFAULT 0;
CREATE UNIQUE INDEX "Concert_name_date_guestScope_key"
  ON "Concert"("name", "date", "guestScope");
DROP INDEX "Concert_name_date_key";
COMMIT;
