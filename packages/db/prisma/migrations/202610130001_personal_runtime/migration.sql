ALTER TABLE "fm_settings" ADD COLUMN "configuration_generation" UUID;
UPDATE "fm_settings" SET "configuration_generation" = gen_random_uuid();
ALTER TABLE "fm_settings" ALTER COLUMN "configuration_generation" SET NOT NULL;
ALTER TABLE "tasks" ADD COLUMN "purpose" TEXT NOT NULL DEFAULT 'user';

CREATE TABLE "user_runtime_settings" (
  "user_id" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "runtime_id" TEXT NOT NULL,
  "enabled" BOOLEAN NOT NULL DEFAULT true,
  "settings_version" INTEGER NOT NULL DEFAULT 1,
  "latest_check_id" UUID,
  "default_harness_id" UUID,
  CONSTRAINT "user_runtime_settings_pkey" PRIMARY KEY ("user_id", "runtime_id")
);
CREATE TABLE "personal_runtime_validations" (
  "id" UUID NOT NULL PRIMARY KEY,
  "user_id" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "runtime_id" TEXT NOT NULL,
  "task_id" UUID NOT NULL UNIQUE REFERENCES "tasks"("id") ON DELETE CASCADE,
  "settings_version" INTEGER NOT NULL,
  "configuration_generation" UUID NOT NULL,
  "model_id" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'pending',
  "reason" TEXT,
  "checked_at" TIMESTAMP(3),
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "personal_runtime_validations_user_id_runtime_id_created_at_idx"
  ON "personal_runtime_validations"("user_id", "runtime_id", "created_at" DESC);
INSERT INTO "user_runtime_settings" ("user_id", "runtime_id", "enabled", "settings_version", "default_harness_id")
SELECT u."id", 'claude', true, 1, p."harness_id" FROM "users" u
LEFT JOIN "runtime_preferences" p ON p."user_id" = u."id";
