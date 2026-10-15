CREATE TABLE "web_provider_account_policies" (
  "id" VARCHAR(128) PRIMARY KEY, "enabled" BOOLEAN NOT NULL DEFAULT false,
  "revision" VARCHAR(128) NOT NULL, "search_cap" INTEGER NOT NULL DEFAULT 100,
  "fetch_cap" INTEGER NOT NULL DEFAULT 100, "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "web_policy_caps_positive" CHECK ("search_cap" >= 0 AND "fetch_cap" >= 0)
);
CREATE TABLE "web_request_receipts" (
  "id" UUID PRIMARY KEY, "task_id" UUID NOT NULL, "account_id" VARCHAR(128) NOT NULL,
  "generation" UUID NOT NULL, "request_id" VARCHAR(128) NOT NULL,
  "tool" VARCHAR(32) NOT NULL, "argument_digest" CHAR(64) NOT NULL,
  "search_units" INTEGER NOT NULL DEFAULT 0, "fetch_units" INTEGER NOT NULL DEFAULT 0,
  "status" VARCHAR(32) NOT NULL DEFAULT 'reserved', "outcome" JSONB,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "settled_at" TIMESTAMP(3),
  CONSTRAINT "web_receipt_account_fk" FOREIGN KEY ("account_id") REFERENCES "web_provider_account_policies"("id") ON DELETE RESTRICT,
  CONSTRAINT "web_receipt_units_nonnegative" CHECK ("search_units" >= 0 AND "fetch_units" >= 0)
);
CREATE UNIQUE INDEX "web_receipt_request_unique" ON "web_request_receipts"("task_id", "generation", "request_id");
CREATE INDEX "web_receipt_account_idx" ON "web_request_receipts"("account_id");
CREATE INDEX "web_receipt_task_idx" ON "web_request_receipts"("task_id");
