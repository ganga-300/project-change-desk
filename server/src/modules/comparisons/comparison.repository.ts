import type { Department, PrismaClient } from '@prisma/client';
import type { DetectedChange } from '../ai/changeDetection';

const versionSelect = {
  id: true,
  versionNumber: true,
  fileName: true,
  status: true,
  uploadedAt: true,
  content: true,
  uploadedBy: { select: { id: true, name: true } },
} as const;

export type ChangeToStore = DetectedChange & { evidenceVerified: boolean };

/** Tenant-scoped access to comparisons and their change items. */
export class ComparisonRepository {
  constructor(private readonly db: PrismaClient) {}

  async findForOrg(orgId: string, comparisonId: string) {
    const comparison = await this.db.comparison.findFirst({
      where: { id: comparisonId, orgId },
      include: {
        project: { select: { id: true, code: true, name: true } },
        baseVersion: { select: { ...versionSelect, approvedContent: true } },
        targetVersion: { select: versionSelect },
        // Only a revision without changes is decided as a whole.
        decisions: { orderBy: { createdAt: 'asc' }, include: { reviewer: { select: { id: true, name: true } } } },
        changes: {
          orderBy: { createdAt: 'asc' },
          include: {
            decisions: {
              orderBy: { createdAt: 'asc' },
              include: { reviewer: { select: { id: true, name: true } } },
            },
          },
        },
      },
    });
    if (!comparison) return null;
    // Compare with the brief in force, so a change that was rejected before is found again if it comes back.
    const { approvedContent, ...base } = comparison.baseVersion;
    return { ...comparison, baseVersion: { ...base, content: approvedContent ?? base.content } };
  }

  /**
   * Atomically moves a comparison into PROCESSING. Only PENDING / FAILED, or a PROCESSING run
   * that has been stuck longer than `staleBefore` (e.g. the server restarted mid-call), can be claimed,
   * so two concurrent retries cannot both call the AI.
   */
  async claimForRun(orgId: string, comparisonId: string, staleBefore: Date): Promise<boolean> {
    const result = await this.db.comparison.updateMany({
      where: {
        id: comparisonId,
        orgId,
        OR: [{ status: { in: ['PENDING', 'FAILED'] } }, { status: 'PROCESSING', startedAt: { lt: staleBefore } }],
      },
      data: { status: 'PROCESSING', attempts: { increment: 1 }, startedAt: new Date(), lastError: null },
    });
    return result.count === 1;
  }

  markFailed(orgId: string, comparisonId: string, error: string) {
    return this.db.comparison.updateMany({
      where: { id: comparisonId, orgId },
      data: { status: 'FAILED', lastError: error.slice(0, 500) },
    });
  }

  /** Stores validated changes and completes the comparison in one transaction (all or nothing). */
  complete(
    comparison: { id: string; orgId: string; projectId: string },
    changes: ChangeToStore[],
    meta: { model: string; promptTokens?: number; completionTokens?: number },
  ) {
    return this.db.$transaction([
      this.db.changeItem.createMany({
        data: changes.map((c) => ({
          orgId: comparison.orgId,
          projectId: comparison.projectId,
          comparisonId: comparison.id,
          field: c.field,
          oldValue: c.oldValue,
          newValue: c.newValue,
          oldEvidence: c.oldEvidence,
          newEvidence: c.newEvidence,
          evidenceVerified: c.evidenceVerified,
          departments: c.departments as Department[],
          suggestedAction: c.suggestedAction,
          certainty: c.certainty,
          rationale: c.rationale,
        })),
      }),
      this.db.comparison.update({
        where: { id: comparison.id },
        data: {
          status: 'COMPLETED',
          completedAt: new Date(),
          model: meta.model,
          promptTokens: meta.promptTokens,
          completionTokens: meta.completionTokens,
        },
      }),
    ]);
  }
}
