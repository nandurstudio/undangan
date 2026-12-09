-- AlterTable
ALTER TABLE "guests"
  ADD COLUMN "first_opened_at" TIMESTAMP(3),
  ADD COLUMN "last_opened_at" TIMESTAMP(3),
  ADD COLUMN "open_count" INTEGER NOT NULL DEFAULT 0;
