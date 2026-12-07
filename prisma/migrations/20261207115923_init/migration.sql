-- CreateEnum
CREATE TYPE "PartnerCategory" AS ENUM ('GYM_HEALTH_CLUB', 'EMPLOYER', 'BENEFITS_PLATFORM', 'INSURER', 'FOOD_DRINK_BRAND', 'LIFESTYLE_PERKS', 'DIGITAL_CREATOR');

-- CreateEnum
CREATE TYPE "PartnerSource" AS ENUM ('MANUAL', 'AI_SUGGESTED', 'PLACES_API');

-- CreateEnum
CREATE TYPE "Stage" AS ENUM ('SOURCING', 'BRIEFING', 'OUTREACH', 'NEGOTIATING', 'SIGNED', 'TRACKING', 'MAINTAINING', 'RENEWED', 'ENDED', 'LOST');

-- CreateEnum
CREATE TYPE "Relationship" AS ENUM ('COLD', 'WARM', 'PERSONAL');

-- CreateEnum
CREATE TYPE "OutreachChannel" AS ENUM ('LINKEDIN', 'EMAIL', 'INTRO', 'EVENT', 'CALL');

-- CreateEnum
CREATE TYPE "OutreachOutcome" AS ENUM ('NO_REPLY', 'REPLIED', 'MEETING', 'DECLINED');

-- CreateEnum
CREATE TYPE "CommercialModelType" AS ENUM ('REVENUE_SHARE', 'MEMBER_DISCOUNT', 'AFFILIATE_FEE', 'BULK_SEATS', 'CO_MARKETING', 'EVENT_SPONSORSHIP', 'BUNDLE', 'PILOT');

-- CreateEnum
CREATE TYPE "ContractStatus" AS ENUM ('DRAFT', 'SENT', 'SIGNED_ARC', 'SIGNED_BOTH');

-- CreateEnum
CREATE TYPE "EventType" AS ENUM ('RUN_CLUB', 'HYROX', 'TALK', 'CONFERENCE', 'NETWORKING', 'AWARDS', 'PARTNER_ACTIVATION');

-- CreateEnum
CREATE TYPE "NewsStatus" AS ENUM ('UNREAD', 'READ', 'NOT_RELEVANT');

-- CreateEnum
CREATE TYPE "MetricSource" AS ENUM ('CSV', 'API');

-- CreateTable
CREATE TABLE "Archetype" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "traits" JSONB NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT false,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Archetype_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ArchetypeVersion" (
    "id" TEXT NOT NULL,
    "archetypeId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "traits" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ArchetypeVersion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Partner" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" "PartnerCategory" NOT NULL,
    "subcategory" TEXT,
    "linkedPartnerIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "website" TEXT,
    "location" TEXT,
    "source" "PartnerSource" NOT NULL DEFAULT 'MANUAL',
    "fitScore" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "priorityRank" INTEGER,
    "stage" "Stage" NOT NULL DEFAULT 'SOURCING',
    "stageHistory" JSONB NOT NULL DEFAULT '[]',
    "expectedCloseDate" TIMESTAMP(3),
    "ownerNotes" TEXT,
    "dataIntegration" TEXT,
    "nextStep" TEXT,
    "lostReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Partner_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Contact" (
    "id" TEXT NOT NULL,
    "partnerId" TEXT NOT NULL,
    "name" TEXT,
    "role" TEXT,
    "suggestedRole" TEXT,
    "email" TEXT,
    "phone" TEXT,
    "linkedinUrl" TEXT,
    "isPrimary" BOOLEAN NOT NULL DEFAULT false,
    "relationship" "Relationship" NOT NULL DEFAULT 'COLD',
    "toVerify" BOOLEAN NOT NULL DEFAULT true,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Contact_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Brief" (
    "id" TEXT NOT NULL,
    "partnerId" TEXT NOT NULL,
    "introBlurb" TEXT,
    "history" TEXT,
    "currentAndPastPartners" JSONB NOT NULL DEFAULT '[]',
    "recentNews" JSONB NOT NULL DEFAULT '[]',
    "brandPillars" JSONB NOT NULL DEFAULT '[]',
    "mutualBenefits" JSONB NOT NULL DEFAULT '{}',
    "risks" JSONB NOT NULL DEFAULT '[]',
    "suggestedCommercialModels" JSONB NOT NULL DEFAULT '[]',
    "sources" JSONB NOT NULL DEFAULT '[]',
    "verified" JSONB NOT NULL DEFAULT '{}',
    "aiGenerated" BOOLEAN NOT NULL DEFAULT false,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Brief_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Outreach" (
    "id" TEXT NOT NULL,
    "partnerId" TEXT NOT NULL,
    "contactId" TEXT,
    "channel" "OutreachChannel" NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "messageText" TEXT,
    "outcome" "OutreachOutcome" NOT NULL DEFAULT 'NO_REPLY',
    "followUpDate" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Outreach_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Conversation" (
    "id" TEXT NOT NULL,
    "partnerId" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "type" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "nextStep" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Conversation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CommercialModel" (
    "id" TEXT NOT NULL,
    "partnerId" TEXT NOT NULL,
    "type" "CommercialModelType" NOT NULL,
    "label" TEXT,
    "parameters" JSONB NOT NULL DEFAULT '{}',
    "scores" JSONB NOT NULL DEFAULT '{}',
    "rank" INTEGER,
    "isHero" BOOLEAN NOT NULL DEFAULT false,
    "isAlternative" BOOLEAN NOT NULL DEFAULT false,
    "partnerFacingSummary" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CommercialModel_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Proposal" (
    "id" TEXT NOT NULL,
    "partnerId" TEXT NOT NULL,
    "heroModelId" TEXT,
    "altModelIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "files" JSONB NOT NULL DEFAULT '[]',
    "version" INTEGER NOT NULL DEFAULT 1,
    "sentDate" TIMESTAMP(3),
    "acceptedModelId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Proposal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Contract" (
    "id" TEXT NOT NULL,
    "partnerId" TEXT NOT NULL,
    "templateType" TEXT NOT NULL,
    "agreedTerms" JSONB NOT NULL DEFAULT '{}',
    "status" "ContractStatus" NOT NULL DEFAULT 'DRAFT',
    "files" JSONB NOT NULL DEFAULT '[]',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Contract_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Deal" (
    "id" TEXT NOT NULL,
    "partnerId" TEXT NOT NULL,
    "heroModelType" "CommercialModelType",
    "finalTerms" JSONB NOT NULL DEFAULT '{}',
    "startDate" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3),
    "renewalDate" TIMESTAMP(3),
    "successMetrics" JSONB NOT NULL DEFAULT '[]',
    "checkInSchedule" JSONB NOT NULL DEFAULT '{}',
    "internalEconomics" JSONB NOT NULL DEFAULT '{}',
    "improvementLog" JSONB NOT NULL DEFAULT '[]',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Deal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PerformanceSnapshot" (
    "id" TEXT NOT NULL,
    "dealId" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "membersAcquired" INTEGER NOT NULL DEFAULT 0,
    "codeRedemptions" INTEGER NOT NULL DEFAULT 0,
    "revenue" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "eventsHeld" INTEGER NOT NULL DEFAULT 0,
    "notes" TEXT,

    CONSTRAINT "PerformanceSnapshot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Event" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3),
    "location" TEXT,
    "type" "EventType" NOT NULL,
    "url" TEXT,
    "notes" TEXT,
    "relatedPartnerId" TEXT,
    "inCalendar" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Event_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NewsItem" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "publishedAt" TIMESTAMP(3) NOT NULL,
    "summary" TEXT,
    "topics" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "relevanceScore" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "status" "NewsStatus" NOT NULL DEFAULT 'UNREAD',
    "isEventLike" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "NewsItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NewsWeight" (
    "id" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "weight" DOUBLE PRECISION NOT NULL DEFAULT 0,

    CONSTRAINT "NewsWeight_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MembershipMetric" (
    "id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "signups" INTEGER NOT NULL,
    "revenue" DOUBLE PRECISION NOT NULL,
    "source" "MetricSource" NOT NULL DEFAULT 'CSV',
    "channel" TEXT,
    "partnerId" TEXT,

    CONSTRAINT "MembershipMetric_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Idea" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT,
    "kind" TEXT NOT NULL DEFAULT 'COMMUNITY',
    "done" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Idea_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Setting" (
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,

    CONSTRAINT "Setting_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE INDEX "ArchetypeVersion_archetypeId_idx" ON "ArchetypeVersion"("archetypeId");

-- CreateIndex
CREATE INDEX "Contact_partnerId_idx" ON "Contact"("partnerId");

-- CreateIndex
CREATE UNIQUE INDEX "Brief_partnerId_key" ON "Brief"("partnerId");

-- CreateIndex
CREATE INDEX "Outreach_partnerId_idx" ON "Outreach"("partnerId");

-- CreateIndex
CREATE INDEX "Conversation_partnerId_idx" ON "Conversation"("partnerId");

-- CreateIndex
CREATE INDEX "CommercialModel_partnerId_idx" ON "CommercialModel"("partnerId");

-- CreateIndex
CREATE INDEX "Proposal_partnerId_idx" ON "Proposal"("partnerId");

-- CreateIndex
CREATE INDEX "Contract_partnerId_idx" ON "Contract"("partnerId");

-- CreateIndex
CREATE INDEX "Deal_partnerId_idx" ON "Deal"("partnerId");

-- CreateIndex
CREATE INDEX "PerformanceSnapshot_dealId_idx" ON "PerformanceSnapshot"("dealId");

-- CreateIndex
CREATE UNIQUE INDEX "NewsItem_url_key" ON "NewsItem"("url");

-- CreateIndex
CREATE UNIQUE INDEX "NewsWeight_kind_key_key" ON "NewsWeight"("kind", "key");

-- CreateIndex
CREATE INDEX "MembershipMetric_date_idx" ON "MembershipMetric"("date");

-- AddForeignKey
ALTER TABLE "ArchetypeVersion" ADD CONSTRAINT "ArchetypeVersion_archetypeId_fkey" FOREIGN KEY ("archetypeId") REFERENCES "Archetype"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Contact" ADD CONSTRAINT "Contact_partnerId_fkey" FOREIGN KEY ("partnerId") REFERENCES "Partner"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Brief" ADD CONSTRAINT "Brief_partnerId_fkey" FOREIGN KEY ("partnerId") REFERENCES "Partner"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Outreach" ADD CONSTRAINT "Outreach_partnerId_fkey" FOREIGN KEY ("partnerId") REFERENCES "Partner"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Outreach" ADD CONSTRAINT "Outreach_contactId_fkey" FOREIGN KEY ("contactId") REFERENCES "Contact"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Conversation" ADD CONSTRAINT "Conversation_partnerId_fkey" FOREIGN KEY ("partnerId") REFERENCES "Partner"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommercialModel" ADD CONSTRAINT "CommercialModel_partnerId_fkey" FOREIGN KEY ("partnerId") REFERENCES "Partner"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Proposal" ADD CONSTRAINT "Proposal_partnerId_fkey" FOREIGN KEY ("partnerId") REFERENCES "Partner"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Contract" ADD CONSTRAINT "Contract_partnerId_fkey" FOREIGN KEY ("partnerId") REFERENCES "Partner"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Deal" ADD CONSTRAINT "Deal_partnerId_fkey" FOREIGN KEY ("partnerId") REFERENCES "Partner"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PerformanceSnapshot" ADD CONSTRAINT "PerformanceSnapshot_dealId_fkey" FOREIGN KEY ("dealId") REFERENCES "Deal"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Event" ADD CONSTRAINT "Event_relatedPartnerId_fkey" FOREIGN KEY ("relatedPartnerId") REFERENCES "Partner"("id") ON DELETE SET NULL ON UPDATE CASCADE;
