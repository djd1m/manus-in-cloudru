DROP TABLE IF EXISTS "subscriptions";
DROP TYPE IF EXISTS "SubscriptionStatus";

CREATE TABLE "fm_settings" (
    "user_id" UUID NOT NULL,
    "ciphertext" BYTEA NOT NULL,
    "nonce" BYTEA NOT NULL,
    "tag" BYTEA NOT NULL,
    "model" TEXT NOT NULL,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "fm_settings_pkey" PRIMARY KEY ("user_id")
);

CREATE TABLE "stored_artifacts" (
    "id" UUID NOT NULL,
    "task_id" UUID NOT NULL,
    "path" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "content" BYTEA NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "stored_artifacts_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "stored_artifacts_task_id_path_key" ON "stored_artifacts"("task_id", "path");
ALTER TABLE "fm_settings" ADD CONSTRAINT "fm_settings_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "stored_artifacts" ADD CONSTRAINT "stored_artifacts_task_id_fkey" FOREIGN KEY ("task_id") REFERENCES "tasks"("id") ON DELETE CASCADE ON UPDATE CASCADE;
