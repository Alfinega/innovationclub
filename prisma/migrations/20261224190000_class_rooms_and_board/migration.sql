-- AlterTable
ALTER TABLE "club_sessions" ADD COLUMN     "agenda" TEXT,
ADD COLUMN     "breakouts" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "classes" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "openMic" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "staffOnly" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "waitingRoom" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "live_messages" ADD COLUMN     "room" INTEGER;

-- AlterTable
ALTER TABLE "live_seats" ADD COLUMN     "room" INTEGER,
ADD COLUMN     "waiting" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "live_strokes" (
    "id" SERIAL NOT NULL,
    "sessionId" TEXT NOT NULL,
    "step" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "live_strokes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "live_strokes_sessionId_id_idx" ON "live_strokes"("sessionId", "id");

-- AddForeignKey
ALTER TABLE "live_strokes" ADD CONSTRAINT "live_strokes_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "club_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

