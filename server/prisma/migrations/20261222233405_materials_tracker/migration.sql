-- CreateEnum
CREATE TYPE "MaterialType" AS ENUM ('BROCHURE', 'SALES_DECK', 'WEB_PAGE', 'RENDER', 'OTHER');

-- CreateTable
CREATE TABLE "Material" (
    "id" TEXT NOT NULL,
    "orgId" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" "MaterialType" NOT NULL,
    "department" "Department" NOT NULL,
    "url" TEXT,
    "facts" TEXT[],
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "archivedAt" TIMESTAMP(3),

    CONSTRAINT "Material_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MaterialFlag" (
    "id" TEXT NOT NULL,
    "orgId" TEXT NOT NULL,
    "materialId" TEXT NOT NULL,
    "changeItemId" TEXT NOT NULL,
    "dueAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolvedAt" TIMESTAMP(3),
    "resolvedById" TEXT,

    CONSTRAINT "MaterialFlag_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Material_orgId_projectId_idx" ON "Material"("orgId", "projectId");

-- CreateIndex
CREATE INDEX "MaterialFlag_orgId_resolvedAt_idx" ON "MaterialFlag"("orgId", "resolvedAt");

-- CreateIndex
CREATE UNIQUE INDEX "MaterialFlag_materialId_changeItemId_key" ON "MaterialFlag"("materialId", "changeItemId");

-- AddForeignKey
ALTER TABLE "Material" ADD CONSTRAINT "Material_orgId_fkey" FOREIGN KEY ("orgId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Material" ADD CONSTRAINT "Material_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Material" ADD CONSTRAINT "Material_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MaterialFlag" ADD CONSTRAINT "MaterialFlag_orgId_fkey" FOREIGN KEY ("orgId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MaterialFlag" ADD CONSTRAINT "MaterialFlag_materialId_fkey" FOREIGN KEY ("materialId") REFERENCES "Material"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MaterialFlag" ADD CONSTRAINT "MaterialFlag_changeItemId_fkey" FOREIGN KEY ("changeItemId") REFERENCES "ChangeItem"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MaterialFlag" ADD CONSTRAINT "MaterialFlag_resolvedById_fkey" FOREIGN KEY ("resolvedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

