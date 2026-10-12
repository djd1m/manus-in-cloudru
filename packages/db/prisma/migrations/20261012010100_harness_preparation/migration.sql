ALTER TABLE "harness_revisions" ADD COLUMN "recipe" JSONB;
ALTER TABLE "tasks" ADD COLUMN "lifecycle_version" INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN "execution_deadline_at" TIMESTAMP(3),
  ADD COLUMN "preparation_state" TEXT NOT NULL DEFAULT 'not_required',
  ADD COLUMN "create_outcome" TEXT NOT NULL DEFAULT 'not_started',
  ADD COLUMN "owner_process_id" TEXT,
  ADD COLUMN "cleanup_state" TEXT NOT NULL DEFAULT 'unknown',
  ADD COLUMN "cleanup_attempted_at" TIMESTAMP(3),
  ADD COLUMN "cleanup_attempt_count" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "cleanup_next_attempt_at" TIMESTAMP(3),
  ADD COLUMN "cleanup_reason" TEXT,
  ADD COLUMN "cancel_requested_at" TIMESTAMP(3);
CREATE TABLE "harness_validations" (
  "id" UUID NOT NULL, "user_id" UUID NOT NULL, "harness_revision_id" UUID NOT NULL,
  "kind" TEXT NOT NULL, "fingerprint" TEXT NOT NULL, "expected_config" JSONB NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'queued', "cancel_requested_at" TIMESTAMP(3),
  "current_step" INTEGER NOT NULL DEFAULT 0, "exit_code" INTEGER,
  "started_at" TIMESTAMP(3), "completed_at" TIMESTAMP(3), "deadline_at" TIMESTAMP(3) NOT NULL,
  "owner_process_id" TEXT, "create_outcome" TEXT NOT NULL DEFAULT 'not_started',
  "sandbox_id" TEXT, "cleanup_state" TEXT NOT NULL DEFAULT 'not_needed',
  "cleanup_attempted_at" TIMESTAMP(3), "cleanup_attempt_count" INTEGER NOT NULL DEFAULT 0,
  "cleanup_next_attempt_at" TIMESTAMP(3), "cleanup_reason" TEXT,
  "log" JSONB NOT NULL DEFAULT '[]', "log_cursor" INTEGER NOT NULL DEFAULT 0,
  "log_truncated" BOOLEAN NOT NULL DEFAULT false, "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "harness_validations_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "harness_validations_user_id_created_at_idx" ON "harness_validations"("user_id", "created_at" DESC);
CREATE INDEX "harness_validations_status_cleanup_state_idx" ON "harness_validations"("status", "cleanup_state");
ALTER TABLE "harness_validations" ADD CONSTRAINT "harness_validations_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "harness_validations" ADD CONSTRAINT "harness_validations_harness_revision_id_fkey" FOREIGN KEY ("harness_revision_id") REFERENCES "harness_revisions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
