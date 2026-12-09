-- CreateEnum
CREATE TYPE "AdminAccessRole" AS ENUM ('SUPERADMIN', 'PANITIA', 'GROUP_ADMIN');

-- CreateEnum
CREATE TYPE "GuestTag" AS ENUM ('PESERTA', 'PANITIA');

-- AlterTable
ALTER TABLE "guests" ADD COLUMN     "tag" "GuestTag" NOT NULL DEFAULT 'PESERTA';

-- CreateTable
CREATE TABLE "admin_accesses" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "role" "AdminAccessRole" NOT NULL DEFAULT 'GROUP_ADMIN',
    "departments" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "passcode" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "admin_accesses_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "admin_accesses_passcode_key" ON "admin_accesses"("passcode");

-- CreateIndex
CREATE INDEX "admin_accesses_role_idx" ON "admin_accesses"("role");

-- CreateIndex
CREATE INDEX "guests_tag_idx" ON "guests"("tag");
