CREATE TABLE "WeddingRsvp" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "normalizedName" TEXT NOT NULL,
    "jiangxiGuests" INTEGER,
    "hubeiGuests" INTEGER,
    "notes" TEXT NOT NULL DEFAULT '',
    "editCodeHash" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "WeddingRsvp_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "WeddingRsvp_positive_guests" CHECK (
        ("jiangxiGuests" IS NULL OR "jiangxiGuests" > 0)
        AND ("hubeiGuests" IS NULL OR "hubeiGuests" > 0)
        AND ("jiangxiGuests" IS NOT NULL OR "hubeiGuests" IS NOT NULL)
    )
);
CREATE UNIQUE INDEX "WeddingRsvp_normalizedName_key" ON "WeddingRsvp"("normalizedName");
CREATE INDEX "WeddingRsvp_updatedAt_id_idx" ON "WeddingRsvp"("updatedAt" DESC, "id");
