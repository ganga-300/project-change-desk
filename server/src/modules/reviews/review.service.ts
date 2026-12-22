import type { Decision } from '@prisma/client';
import type { EventBus } from '../../lib/eventBus';
import { AppError } from '../../lib/errors';
import type { AuthContext } from '../../types/express';
import { OrgConfigFactory } from '../organizations/orgConfig';
import type { ReviewRepository } from './review.repository';

export interface DecisionInput {
  decision: Decision;
  comment?: string | null;
}

export class ReviewService {
  constructor(
    private readonly repo: ReviewRepository,
    private readonly events: EventBus,
  ) {}

  async decide(auth: AuthContext, changeId: string, input: DecisionInput) {
    const change = await this.repo.findChange(auth.orgId, changeId);
    if (!change) throw AppError.notFound('Change not found');
    if (change.status !== 'PENDING') throw AppError.conflict('This change has already been decided');
    if (change.comparison.targetVersion.status !== 'PENDING_REVIEW') {
      throw AppError.conflict('This revision is no longer under review');
    }

    // The organisation's approval strategy decides what a valid decision looks like.
    const org = OrgConfigFactory.create(change.org);
    org.approval.validate(input);

    const comment = input.comment?.trim() || null;
    const result = await this.repo.decide({
      orgId: auth.orgId,
      changeId,
      comparisonId: change.comparison.id,
      projectId: change.project.id,
      targetVersionId: change.comparison.targetVersion.id,
      reviewerId: auth.userId,
      decision: input.decision,
      comment,
    });

    if (input.decision === 'APPROVED') {
      await this.events.emit('change.approved', {
        orgId: auth.orgId,
        changeItemId: change.id,
        projectId: change.project.id,
        projectCode: change.project.code,
        projectName: change.project.name,
        field: change.field,
        oldValue: change.oldValue,
        newValue: change.newValue,
        departments: change.departments,
        suggestedAction: change.suggestedAction,
        reviewerName: auth.name,
      });
    }
    return { changeId, decision: input.decision, comment, ...result };
  }

  async closeWithoutChanges(auth: AuthContext, comparisonId: string, input: DecisionInput) {
    const comparison = await this.repo.findComparison(auth.orgId, comparisonId);
    if (!comparison) throw AppError.notFound('Comparison not found');
    if (comparison.status !== 'COMPLETED') throw AppError.conflict('The comparison has not completed yet');
    if (comparison._count.changes > 0) throw AppError.conflict('Review each detected change instead');
    OrgConfigFactory.create(comparison.org).approval.validate(input);
    const versionStatus = await this.repo.closeWithoutChanges({
      orgId: auth.orgId,
      comparisonId,
      projectId: comparison.projectId,
      targetVersionId: comparison.targetVersion.id,
      reviewerId: auth.userId,
      decision: input.decision,
      comment: input.comment?.trim() || null,
    });
    return { comparisonId, versionStatus };
  }

  async queue(orgId: string) {
    const items = await this.repo.queue(orgId);
    return items.map(({ changes, ...c }) => ({
      ...c,
      counts: {
        total: changes.length,
        pending: changes.filter((x) => x.status === 'PENDING').length,
        approved: changes.filter((x) => x.status === 'APPROVED').length,
        rejected: changes.filter((x) => x.status === 'REJECTED').length,
        unverified: changes.filter((x) => !x.evidenceVerified).length,
        inferred: changes.filter((x) => x.certainty === 'INFERRED').length,
      },
    }));
  }

  history(orgId: string) {
    return this.repo.history(orgId);
  }
}
