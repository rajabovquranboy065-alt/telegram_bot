-- AlterTable
ALTER TABLE "Test" ADD COLUMN     "creatorId" TEXT;

-- AddForeignKey
ALTER TABLE "Test" ADD CONSTRAINT "Test_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "user"("telegramId") ON DELETE SET NULL ON UPDATE CASCADE;
