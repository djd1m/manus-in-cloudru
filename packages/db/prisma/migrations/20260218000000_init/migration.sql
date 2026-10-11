-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "TaskStatus" AS ENUM ('pending', 'creating_sandbox', 'executing', 'completed', 'failed', 'interrupted');

-- CreateEnum
CREATE TYPE "PlanTier" AS ENUM ('free', 'starter', 'pro', 'business');

-- CreateEnum
CREATE TYPE "TaskTemplate" AS ENUM ('research', 'code', 'browse', 'webapp', 'document');

-- CreateEnum
CREATE TYPE "SandboxEventType" AS ENUM ('agent_message', 'tool_call', 'tool_result', 'subagent_spawn', 'file_created', 'error', 'task_complete', 'artifacts_ready', 'unknown');

-- CreateEnum
CREATE TYPE "SubscriptionStatus" AS ENUM ('active', 'past_due', 'canceled', 'trialing');

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "password_hash" TEXT,
    "plan" "PlanTier" NOT NULL DEFAULT 'free',
    "tasks_used_this_month" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tasks" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "input_text" TEXT NOT NULL,
    "input_files" JSONB NOT NULL DEFAULT '[]',
    "template" "TaskTemplate",
    "status" "TaskStatus" NOT NULL DEFAULT 'pending',
    "sandbox_id" TEXT,
    "session_id" TEXT,
    "artifacts" JSONB NOT NULL DEFAULT '[]',
    "tokens_used" INTEGER,
    "error" TEXT,
    "started_at" TIMESTAMP(3),
    "completed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tasks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "task_events" (
    "id" UUID NOT NULL,
    "task_id" UUID NOT NULL,
    "sequence" INTEGER NOT NULL,
    "type" "SandboxEventType" NOT NULL,
    "data" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "task_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "subscriptions" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "plan" "PlanTier" NOT NULL,
    "status" "SubscriptionStatus" NOT NULL DEFAULT 'active',
    "payment_id" TEXT,
    "current_period_end" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "subscriptions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shared_results" (
    "id" UUID NOT NULL,
    "task_id" UUID NOT NULL,
    "public_token" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "shared_results_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "idx_task_user_created" ON "tasks"("user_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "idx_task_status" ON "tasks"("status");

-- CreateIndex
CREATE INDEX "idx_task_event_task_seq" ON "task_events"("task_id", "sequence");

-- CreateIndex
CREATE UNIQUE INDEX "task_events_task_id_sequence_key" ON "task_events"("task_id", "sequence");

-- CreateIndex
CREATE INDEX "idx_subscription_user_status" ON "subscriptions"("user_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "shared_results_public_token_key" ON "shared_results"("public_token");

-- AddForeignKey
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "task_events" ADD CONSTRAINT "task_events_task_id_fkey" FOREIGN KEY ("task_id") REFERENCES "tasks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

