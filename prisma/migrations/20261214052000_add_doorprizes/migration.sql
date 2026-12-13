CREATE TABLE IF NOT EXISTS "doorprizes" (
  "id" UUID NOT NULL,
  "event_id" UUID NOT NULL,
  "description" TEXT NOT NULL,
  "jumlah" INTEGER NOT NULL DEFAULT 1,
  "image" TEXT,
  "is_closed" BOOLEAN NOT NULL DEFAULT false,
  "sort_order" INTEGER NOT NULL DEFAULT 0,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "doorprizes_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "doorprizes_event_id_idx"
  ON "doorprizes"("event_id");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'doorprizes_event_id_fkey'
  ) THEN
    ALTER TABLE "doorprizes"
      ADD CONSTRAINT "doorprizes_event_id_fkey"
      FOREIGN KEY ("event_id") REFERENCES "events"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS "doorprize_winners" (
  "id" UUID NOT NULL,
  "doorprize_id" UUID NOT NULL,
  "guest_id" UUID NOT NULL,
  "won_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "doorprize_winners_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "doorprize_winners_guest_id_key"
  ON "doorprize_winners"("guest_id");

CREATE INDEX IF NOT EXISTS "doorprize_winners_doorprize_id_idx"
  ON "doorprize_winners"("doorprize_id");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'doorprize_winners_doorprize_id_fkey'
  ) THEN
    ALTER TABLE "doorprize_winners"
      ADD CONSTRAINT "doorprize_winners_doorprize_id_fkey"
      FOREIGN KEY ("doorprize_id") REFERENCES "doorprizes"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'doorprize_winners_guest_id_fkey'
  ) THEN
    ALTER TABLE "doorprize_winners"
      ADD CONSTRAINT "doorprize_winners_guest_id_fkey"
      FOREIGN KEY ("guest_id") REFERENCES "guests"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
