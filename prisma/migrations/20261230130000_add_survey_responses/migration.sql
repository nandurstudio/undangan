-- CreateTable
CREATE TABLE "survey_responses" (
    "id" UUID NOT NULL,
    "guest_id" UUID NOT NULL,
    "venue_rating" INTEGER NOT NULL,
    "program_rating" INTEGER NOT NULL,
    "catering_rating" INTEGER NOT NULL,
    "gimmick_rating" INTEGER NOT NULL,
    "overall_rating" INTEGER NOT NULL,
    "impression" TEXT,
    "improvement" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "survey_responses_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "survey_responses_guest_id_key" ON "survey_responses"("guest_id");

-- CreateIndex
CREATE INDEX "survey_responses_overall_rating_idx" ON "survey_responses"("overall_rating");

-- AddForeignKey
ALTER TABLE "survey_responses" ADD CONSTRAINT "survey_responses_guest_id_fkey" FOREIGN KEY ("guest_id") REFERENCES "guests"("id") ON DELETE CASCADE ON UPDATE CASCADE;
