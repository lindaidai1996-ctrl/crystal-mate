CREATE TYPE "WeddingGuestSide" AS ENUM ('GROOM', 'BRIDE');

ALTER TABLE "WeddingRsvp" ADD COLUMN "guestSide" "WeddingGuestSide";
