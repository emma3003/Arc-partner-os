-- AlterTable
ALTER TABLE "Deal" ADD COLUMN     "highlights" JSONB NOT NULL DEFAULT '[]',
ADD COLUMN     "lastCheckIn" TIMESTAMP(3),
ADD COLUMN     "launchKit" JSONB;
