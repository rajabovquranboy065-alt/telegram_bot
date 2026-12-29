-- CreateTable
CREATE TABLE "Test" (
    "id" SERIAL NOT NULL,
    "code" INTEGER,
    "answers" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Test_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TestResult" (
    "id" SERIAL NOT NULL,
    "telegramId" TEXT,
    "fullname" TEXT,
    "testId" INTEGER,
    "userAnswers" TEXT,
    "score" INTEGER,
    "total_quest" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TestResult_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Test_code_key" ON "Test"("code");
