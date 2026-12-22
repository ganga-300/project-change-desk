import type { Decision, PrismaClient } from '@prisma/client';
import { AppError } from '../../lib/errors';
import { approvedText } from './approvedText';

export class ReviewRepository {
  constructor(private readonly db: PrismaClient) {}

  findChange(orgId: string, changeId: string) {
    return this.db.changeItem.findFirst({
      where: { id: changeId, orgId },
      include: {
        org: true,
        project: { select: { id: true, code: true, name: true } },
        comparison: { select: { id: true, status: true, targetVersion: { select: { id: true, status: true } } } },
      },
    });
  }

  findComparison(orgId: string, comparisonId: string) {
    return this.db.comparison.findFirst({
      where: { id: comparisonId, orgId },
      include: { org: true, targetVersion: { select: { id: true, status: true } }, _count: { select: { changes: true } } },
    });
  }

  /**
   * Records one decision and, when it is the last pending change of the revision, finalises the
   * version. All in one transaction:
   *  - the conditional update (status must still be PENDING) makes double-approval impossible,
   *    even with two reviewers clicking at the same time;
   *  - the lock on the version makes decisions of one revision run one after another, so exactly one
   *    of them is the last and finalises it;
   *  - the version becomes the project's current version only if at least one change was approved,
   *    and rejected changes are kept out of the brief in force (approvedContent).
   */
  decide(args: {
    orgId: string;
    changeId: string;
    comparisonId: string;
    projectId: string;
    targetVersionId: string;
    reviewerId: string;
    decision: Decision;
    comment: string | null;
  }) {
    return this.db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "DocumentVersion" WHERE id = ${args.targetVersionId} AND "orgId" = ${args.orgId} FOR UPDATE`;

      const updated = await tx.changeItem.updateMany({
        where: { id: args.changeId, orgId: args.orgId, status: 'PENDING' },
        data: { status: args.decision, decidedAt: new Date() },
      });
      if (updated.count !== 1) throw AppError.conflict('This change has already been decided');

      await tx.reviewDecision.create({
        data: {
          orgId: args.orgId,
          changeItemId: args.changeId,
          reviewerId: args.reviewerId,
          decision: args.decision,
          comment: args.comment,
        },
      });

      const changes = await tx.changeItem.findMany({ where: { orgId: args.orgId, comparisonId: args.comparisonId } });
      const stillPending = changes.filter((c) => c.status === 'PENDING').length;
      if (stillPending > 0) return { versionStatus: 'PENDING_REVIEW' as const, remaining: stillPending };

      const approved = changes.filter((c) => c.status === 'APPROVED');
      const rejected = changes.filter((c) => c.status === 'REJECTED');
      if (approved.length > 0 && rejected.length > 0) {
        const version = await tx.documentVersion.findFirstOrThrow({
          where: { id: args.targetVersionId, orgId: args.orgId },
          select: { content: true },
        });
        await tx.documentVersion.update({
          where: { id: args.targetVersionId },
          data: { approvedContent: approvedText(version.content, rejected, approved) },
        });
      }
      const versionStatus = await finaliseVersion(tx, args, approved.length > 0);
      return { versionStatus, remaining: 0 };
    });
  }

  /** For a completed comparison that found no changes: the reviewer accepts or rejects the revision as a whole. */
  closeWithoutChanges(args: {
    orgId: string;
    comparisonId: string;
    projectId: string;
    targetVersionId: string;
    reviewerId: string;
    decision: Decision;
    comment: string | null;
  }) {
    return this.db.$transaction(async (tx) => {
      const versionStatus = await finaliseVersion(tx, args, args.decision === 'APPROVED');
      await tx.reviewDecision.create({
        data: {
          orgId: args.orgId,
          comparisonId: args.comparisonId,
          reviewerId: args.reviewerId,
          decision: args.decision,
          comment: args.comment,
        },
      });
      return versionStatus;
    });
  }

  queue(orgId: string) {
    return this.db.comparison.findMany({
      where: { orgId, targetVersion: { status: 'PENDING_REVIEW' } },
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        status: true,
        attempts: true,
        lastError: true,
        createdAt: true,
        project: { select: { id: true, code: true, name: true } },
        baseVersion: { select: { versionNumber: true } },
        targetVersion: { select: { versionNumber: true, fileName: true, uploadedAt: true, uploadedBy: { select: { name: true } } } },
        changes: { select: { status: true, evidenceVerified: true, certainty: true } },
      },
    });
  }

  history(orgId: string) {
    return this.db.reviewDecision.findMany({
      where: { orgId },
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: {
        reviewer: { select: { id: true, name: true } },
        changeItem: {
          select: {
            id: true,
            field: true,
            oldValue: true,
            newValue: true,
            comparisonId: true,
            project: { select: { id: true, code: true, name: true } },
          },
        },
        comparison: {
          select: {
            id: true,
            project: { select: { id: true, code: true, name: true } },
            targetVersion: { select: { versionNumber: true } },
          },
        },
      },
    });
  }
}

type Tx = Parameters<Parameters<PrismaClient['$transaction']>[0]>[0];

async function finaliseVersion(tx: Tx, args: { orgId: string; projectId: string; targetVersionId: string }, accept: boolean) {
  // Guard: only a version still under review can be finalised.
  const res = await tx.documentVersion.updateMany({
    where: { id: args.targetVersionId, orgId: args.orgId, status: 'PENDING_REVIEW' },
    data: { status: accept ? 'APPROVED' : 'REJECTED' },
  });
  if (res.count !== 1) throw AppError.conflict('This revision has already been finalised');
  if (accept) await tx.project.update({ where: { id: args.projectId }, data: { currentVersionId: args.targetVersionId } });
  return accept ? ('APPROVED' as const) : ('REJECTED' as const);
}
