CREATE TABLE "harnesses" (
  "id" UUID NOT NULL, "user_id" UUID NOT NULL, "name" TEXT NOT NULL,
  "deleted_at" TIMESTAMP(3), "current_revision_id" UUID,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "harnesses_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "harnesses_user_id_deleted_at_idx" ON "harnesses"("user_id", "deleted_at");
ALTER TABLE "harnesses" ADD CONSTRAINT "harnesses_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
CREATE TABLE "harness_revisions" (
  "id" UUID NOT NULL, "harness_id" UUID NOT NULL, "instructions" TEXT NOT NULL,
  "digest" TEXT NOT NULL, "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "harness_revisions_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "harness_revisions_harness_id_idx" ON "harness_revisions"("harness_id");
ALTER TABLE "harness_revisions" ADD CONSTRAINT "harness_revisions_harness_id_fkey" FOREIGN KEY ("harness_id") REFERENCES "harnesses"("id") ON DELETE CASCADE ON UPDATE CASCADE;
CREATE TABLE "runtime_preferences" (
  "user_id" UUID NOT NULL, "runtime_id" TEXT NOT NULL DEFAULT 'claude',
  "harness_id" UUID NOT NULL, "version" INTEGER NOT NULL DEFAULT 1,
  CONSTRAINT "runtime_preferences_pkey" PRIMARY KEY ("user_id")
);
ALTER TABLE "runtime_preferences" ADD CONSTRAINT "runtime_preferences_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "tasks" ADD COLUMN "execution_snapshot" JSONB;
