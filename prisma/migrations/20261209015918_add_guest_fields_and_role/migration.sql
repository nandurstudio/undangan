-- CreateEnum
CREATE TYPE "GuestRole" AS ENUM ('PESERTA', 'PIC_BIS', 'PIC');

-- AlterTable
ALTER TABLE "guests" ADD COLUMN     "email_kantor" TEXT,
ADD COLUMN     "email_pribadi" TEXT,
ADD COLUMN     "nik" TEXT,
ADD COLUMN     "role" "GuestRole" NOT NULL DEFAULT 'PESERTA';

-- CreateIndex
CREATE INDEX "guests_nik_idx" ON "guests"("nik");

-- CreateIndex
CREATE INDEX "guests_role_idx" ON "guests"("role");
