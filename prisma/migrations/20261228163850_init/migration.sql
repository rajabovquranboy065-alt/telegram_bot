-- CreateEnum
CREATE TYPE "steps" AS ENUM ('fullname', 'contact', 'region', 'complate');

-- CreateTable
CREATE TABLE "User" (
    "id" SERIAL NOT NULL,
    "telegramId" TEXT NOT NULL,
    "fullname" TEXT,
    "contact" TEXT,
    "region" TEXT,
    "step" TEXT NOT NULL DEFAULT 'fullname',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_telegramId_key" ON "User"("telegramId");

-- CreateIndex
CREATE UNIQUE INDEX "User_contact_key" ON "User"("contact");
