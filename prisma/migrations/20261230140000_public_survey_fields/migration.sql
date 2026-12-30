-- AlterTable
ALTER TABLE "survey_responses" ALTER COLUMN "guest_id" DROP NOT NULL;
ALTER TABLE "survey_responses" ADD COLUMN "respondent_name" TEXT;
ALTER TABLE "survey_responses" ADD COLUMN "respondent_department" TEXT;
ALTER TABLE "survey_responses" ADD COLUMN "source" TEXT NOT NULL DEFAULT 'PUBLIC';
