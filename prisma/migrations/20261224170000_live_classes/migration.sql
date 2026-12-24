-- AlterTable
ALTER TABLE "club_sessions" ADD COLUMN     "cancelledAt" TIMESTAMP(3),
ADD COLUMN     "chatOn" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "endedAt" TIMESTAMP(3),
ADD COLUMN     "online" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "startedAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "live_seats" (
    "sessionId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "host" BOOLEAN NOT NULL,
    "visit" TEXT NOT NULL,
    "canSpeak" BOOLEAN NOT NULL DEFAULT false,
    "handUpAt" TIMESTAMP(3),
    "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "leftAt" TIMESTAMP(3),
    "removedAt" TIMESTAMP(3),
    "secondsIn" INTEGER NOT NULL DEFAULT 0,
    "rtcSessionId" TEXT,
    "tracks" JSONB NOT NULL DEFAULT '[]',
    "health" JSONB,

    CONSTRAINT "live_seats_pkey" PRIMARY KEY ("sessionId","userId")
);

-- CreateTable
CREATE TABLE "live_messages" (
    "id" SERIAL NOT NULL,
    "sessionId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "hiddenAt" TIMESTAMP(3),

    CONSTRAINT "live_messages_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "live_messages_sessionId_id_idx" ON "live_messages"("sessionId", "id");

-- AddForeignKey
ALTER TABLE "live_seats" ADD CONSTRAINT "live_seats_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "club_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "live_seats" ADD CONSTRAINT "live_seats_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "live_messages" ADD CONSTRAINT "live_messages_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "club_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "live_messages" ADD CONSTRAINT "live_messages_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

