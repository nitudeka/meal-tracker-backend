-- CreateTable
CREATE TABLE "public"."User" (
    "email" TEXT NOT NULL,
    "name" TEXT,
    "googleId" TEXT
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "public"."User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "User_googleId_key" ON "public"."User"("googleId");
