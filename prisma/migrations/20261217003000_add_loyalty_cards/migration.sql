-- CreateEnum
CREATE TYPE "LoyaltyClaimStatus" AS ENUM ('NONE', 'CLAIMED', 'FULFILLED');

-- CreateEnum
CREATE TYPE "LoyaltyEventType" AS ENUM ('INITIAL', 'ORDER_DELIVERED', 'ADMIN_ADJUST', 'REWARD_CLAIMED', 'REWARD_FULFILLED', 'CARD_RESET');

-- AlterTable
ALTER TABLE "Order" ADD COLUMN "loyaltyStampedAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "LoyaltyCard" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "stamps" INTEGER NOT NULL DEFAULT 2,
    "targetStamps" INTEGER,
    "claimStatus" "LoyaltyClaimStatus" NOT NULL DEFAULT 'NONE',
    "claimedAt" TIMESTAMP(3),
    "fulfilledAt" TIMESTAMP(3),
    "cyclesCompleted" INTEGER NOT NULL DEFAULT 0,
    "adminNote" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LoyaltyCard_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LoyaltyEvent" (
    "id" TEXT NOT NULL,
    "cardId" TEXT NOT NULL,
    "orderId" TEXT,
    "adminUserId" TEXT,
    "type" "LoyaltyEventType" NOT NULL,
    "delta" INTEGER NOT NULL DEFAULT 0,
    "stampsAfter" INTEGER NOT NULL,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LoyaltyEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "LoyaltyCard_userId_key" ON "LoyaltyCard"("userId");

-- CreateIndex
CREATE INDEX "LoyaltyCard_claimStatus_updatedAt_idx" ON "LoyaltyCard"("claimStatus", "updatedAt");

-- CreateIndex
CREATE INDEX "LoyaltyEvent_cardId_createdAt_idx" ON "LoyaltyEvent"("cardId", "createdAt");

-- CreateIndex
CREATE INDEX "LoyaltyEvent_orderId_idx" ON "LoyaltyEvent"("orderId");

-- AddForeignKey
ALTER TABLE "LoyaltyCard" ADD CONSTRAINT "LoyaltyCard_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LoyaltyEvent" ADD CONSTRAINT "LoyaltyEvent_cardId_fkey" FOREIGN KEY ("cardId") REFERENCES "LoyaltyCard"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LoyaltyEvent" ADD CONSTRAINT "LoyaltyEvent_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE SET NULL ON UPDATE CASCADE;
