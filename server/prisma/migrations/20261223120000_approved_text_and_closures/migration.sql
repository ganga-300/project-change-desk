-- The brief in force when a reviewer rejected some of a revision's changes. The uploaded file is never altered.
ALTER TABLE "DocumentVersion" ADD COLUMN "approvedContent" TEXT;

-- A revision without changes is decided as a whole, so its decision belongs to the comparison.
ALTER TABLE "ReviewDecision" ALTER COLUMN "changeItemId" DROP NOT NULL;
ALTER TABLE "ReviewDecision" ADD COLUMN "comparisonId" TEXT;
ALTER TABLE "ReviewDecision" ADD CONSTRAINT "ReviewDecision_comparisonId_fkey" FOREIGN KEY ("comparisonId") REFERENCES "Comparison"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ReviewDecision" ADD CONSTRAINT "ReviewDecision_one_subject" CHECK (num_nonnulls("changeItemId", "comparisonId") = 1);
CREATE INDEX "ReviewDecision_comparisonId_idx" ON "ReviewDecision"("comparisonId");
