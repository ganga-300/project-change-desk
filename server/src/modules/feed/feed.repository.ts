import type { Department, PrismaClient } from '@prisma/client';

export interface FeedFilter {
  projectId?: string;
  department?: Department;
}

/** Approved changes only: pending or rejected items never appear in the feed. */
export class FeedRepository {
  constructor(private readonly db: PrismaClient) {}

  listApproved(orgId: string, filter: FeedFilter) {
    return this.db.changeItem.findMany({
      where: {
        orgId,
        status: 'APPROVED',
        ...(filter.projectId ? { projectId: filter.projectId } : {}),
        ...(filter.department ? { departments: { has: filter.department } } : {}),
      },
      orderBy: { decidedAt: 'desc' },
      take: 200,
      select: {
        id: true,
        field: true,
        oldValue: true,
        newValue: true,
        oldEvidence: true,
        newEvidence: true,
        evidenceVerified: true,
        departments: true,
        suggestedAction: true,
        certainty: true,
        rationale: true,
        decidedAt: true,
        project: { select: { id: true, code: true, name: true } },
        comparison: {
          select: { id: true, baseVersion: { select: { versionNumber: true } }, targetVersion: { select: { versionNumber: true } } },
        },
        decisions: {
          where: { decision: 'APPROVED' },
          take: 1,
          select: { comment: true, createdAt: true, reviewer: { select: { name: true } } },
        },
      },
    });
  }
}
