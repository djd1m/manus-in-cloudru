CREATE TABLE "harness_sources" (
  "id" UUID NOT NULL,
  "user_id" UUID NOT NULL,
  "source_kind" TEXT NOT NULL,
  "source_ref" TEXT NOT NULL,
  "resolved_commit" TEXT,
  "transport_digest" TEXT NOT NULL,
  "content_digest" TEXT NOT NULL,
  "manifest" JSONB NOT NULL,
  "bundle" BYTEA NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "harness_sources_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "harness_sources_kind_check" CHECK ("source_kind" IN ('catalogue', 'upload', 'git')),
  CONSTRAINT "harness_sources_digest_check" CHECK ("transport_digest" ~ '^[a-f0-9]{64}$' AND "content_digest" ~ '^[a-f0-9]{64}$'),
  CONSTRAINT "harness_sources_bundle_size_check" CHECK (octet_length("bundle") <= 36700160),
  CONSTRAINT "harness_sources_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "harness_sources_user_id_idx" ON "harness_sources"("user_id");
CREATE FUNCTION "reject_harness_source_update"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN RAISE EXCEPTION 'Harness source rows are immutable'; END;
$$;
CREATE TRIGGER "harness_sources_immutable" BEFORE UPDATE ON "harness_sources" FOR EACH ROW EXECUTE FUNCTION "reject_harness_source_update"();
ALTER TABLE "harness_revisions" ADD COLUMN "source_id" UUID, ADD COLUMN "selected_source_entries" JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE "harness_revisions" ADD CONSTRAINT "harness_revisions_source_id_fkey" FOREIGN KEY ("source_id") REFERENCES "harness_sources"("id") ON DELETE CASCADE ON UPDATE CASCADE;
CREATE TABLE "harness_import_previews" (
  "id" UUID NOT NULL,
  "user_id" UUID NOT NULL,
  "source_id" UUID NOT NULL,
  "proposed_name" TEXT NOT NULL,
  "target_harness_id" UUID,
  "expected_revision_id" UUID,
  "expected_name" TEXT,
  "expires_at" TIMESTAMP(3) NOT NULL,
  "confirmed_harness_id" UUID,
  "confirmed_revision_id" UUID,
  "confirmed_display_name" TEXT,
  "confirmation_fingerprint" TEXT,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "harness_import_previews_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "harness_import_previews_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "harness_import_previews_source_id_fkey" FOREIGN KEY ("source_id") REFERENCES "harness_sources"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "harness_import_previews_user_id_expires_at_idx" ON "harness_import_previews"("user_id", "expires_at");
