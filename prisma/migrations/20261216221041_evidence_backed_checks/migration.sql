-- CreateEnum
CREATE TYPE "AssumptionCategory" AS ENUM ('COMPANY', 'INDUSTRY', 'MACRO', 'REGULATORY', 'VALUATION', 'OTHER');

-- CreateEnum
CREATE TYPE "CheckConfidence" AS ENUM ('LOW', 'MEDIUM', 'HIGH');

-- CreateEnum
CREATE TYPE "CheckTrigger" AS ENUM ('MANUAL', 'SCHEDULED');

-- CreateEnum
CREATE TYPE "AssumptionCheckKind" AS ENUM ('AUTO', 'OVERRIDE', 'FAILED');

-- CreateEnum
CREATE TYPE "ThesisEventType" AS ENUM ('CREATED', 'EDITED', 'CHECKED', 'OVERRIDDEN', 'ALERTED', 'CLOSED', 'EXPORTED');

-- AlterTable
ALTER TABLE "Assumption" ADD COLUMN     "category" "AssumptionCategory" NOT NULL DEFAULT 'OTHER',
ADD COLUMN     "confidence" "CheckConfidence",
ADD COLUMN     "overridden" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "verified" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "Check" ADD COLUMN     "previousScore" INTEGER,
ADD COLUMN     "trigger" "CheckTrigger" NOT NULL DEFAULT 'MANUAL';

-- CreateTable
CREATE TABLE "AssumptionCheck" (
    "id" TEXT NOT NULL,
    "assumptionId" TEXT NOT NULL,
    "checkId" TEXT,
    "kind" "AssumptionCheckKind" NOT NULL,
    "status" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "confidence" "CheckConfidence",
    "sources" JSONB NOT NULL DEFAULT '[]',
    "verified" BOOLEAN NOT NULL DEFAULT false,
    "overrideNote" TEXT,
    "model" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AssumptionCheck_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ThesisEvent" (
    "id" TEXT NOT NULL,
    "thesisId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" "ThesisEventType" NOT NULL,
    "data" JSONB NOT NULL DEFAULT '{}',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ThesisEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AssumptionCheck_assumptionId_createdAt_idx" ON "AssumptionCheck"("assumptionId", "createdAt");

-- CreateIndex
CREATE INDEX "ThesisEvent_thesisId_createdAt_idx" ON "ThesisEvent"("thesisId", "createdAt");

-- AddForeignKey
ALTER TABLE "AssumptionCheck" ADD CONSTRAINT "AssumptionCheck_assumptionId_fkey" FOREIGN KEY ("assumptionId") REFERENCES "Assumption"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AssumptionCheck" ADD CONSTRAINT "AssumptionCheck_checkId_fkey" FOREIGN KEY ("checkId") REFERENCES "Check"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ThesisEvent" ADD CONSTRAINT "ThesisEvent_thesisId_fkey" FOREIGN KEY ("thesisId") REFERENCES "Thesis"("id") ON DELETE CASCADE ON UPDATE CASCADE;
