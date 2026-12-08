-- CreateEnum
CREATE TYPE "CheckInCategory" AS ENUM ('ABSENSI', 'MAKAN', 'GIMMICK', 'H_PLUS_7');

-- AlterTable
ALTER TABLE "events" ADD COLUMN "enabled_qr_categories" "CheckInCategory"[] NOT NULL DEFAULT ARRAY['ABSENSI']::"CheckInCategory"[];

-- DropIndex
DROP INDEX IF EXISTS "check_ins_guest_id_key";

-- AlterTable
ALTER TABLE "check_ins" ADD COLUMN "category" "CheckInCategory" NOT NULL DEFAULT 'ABSENSI';

-- CreateIndex
CREATE INDEX "check_ins_category_idx" ON "check_ins"("category");

-- CreateIndex
CREATE UNIQUE INDEX "check_ins_guest_id_category_key" ON "check_ins"("guest_id", "category");
