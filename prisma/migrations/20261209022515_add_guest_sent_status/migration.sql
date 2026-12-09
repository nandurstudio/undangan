-- AlterTable
ALTER TABLE "guests" ADD COLUMN     "sent_at" TIMESTAMP(3),
ADD COLUMN     "sent_count" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "sent_via" TEXT;
