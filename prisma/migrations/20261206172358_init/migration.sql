-- CreateTable
CREATE TABLE "ChallengeDayArchive" (
    "challengeKey" CHAR(64) NOT NULL,
    "date" DATE NOT NULL,
    "player" CHAR(1) NOT NULL,
    "effective" INTEGER NOT NULL,
    "overflowRecoveryTarget" BIGINT,
    "observedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "ChallengeDayArchive_pkey" PRIMARY KEY ("challengeKey","date","player")
);
