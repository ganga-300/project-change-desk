import { AppError } from '../../lib/errors';

export type ReviewDecisionInput = { decision: 'APPROVED' | 'REJECTED'; comment?: string | null };

/**
 * Strategy pattern: each organisation picks an approval policy by name in its config.
 * The review service only talks to this interface, so adding a policy never touches workflow code.
 */
export interface ApprovalStrategy {
  readonly name: string;
  readonly description: string;
  /** Throws AppError (400) when the decision does not satisfy the policy. */
  validate(input: ReviewDecisionInput): void;
}

function hasComment(input: ReviewDecisionInput) {
  return typeof input.comment === 'string' && input.comment.trim().length > 0;
}

/** Comment required only when rejecting. */
export class StandardApprovalStrategy implements ApprovalStrategy {
  readonly name = 'standard';
  readonly description = 'A comment is required when rejecting a change.';
  validate(input: ReviewDecisionInput) {
    if (input.decision === 'REJECTED' && !hasComment(input)) {
      throw AppError.badRequest('A comment is required when rejecting a change');
    }
  }
}

/** Comment required for every decision (audit-heavy organisations). */
export class StrictApprovalStrategy implements ApprovalStrategy {
  readonly name = 'strict';
  readonly description = 'A comment is required for every approval and rejection.';
  validate(input: ReviewDecisionInput) {
    if (!hasComment(input)) {
      throw AppError.badRequest('This organisation requires a comment for every review decision');
    }
  }
}

export const approvalStrategies: Record<string, () => ApprovalStrategy> = {
  standard: () => new StandardApprovalStrategy(),
  strict: () => new StrictApprovalStrategy(),
};

export type ApprovalStrategyName = keyof typeof approvalStrategies;
