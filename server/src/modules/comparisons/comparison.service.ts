import { AppError } from '../../lib/errors';
import { AiProviderError, verifyEvidence, type ChangeDetectionProvider } from '../ai/changeDetection';
import type { ComparisonRepository } from './comparison.repository';

export class ComparisonService {
  constructor(
    private readonly repo: ComparisonRepository,
    private readonly ai: ChangeDetectionProvider,
    private readonly staleAfterMs: number,
  ) {}

  async get(orgId: string, comparisonId: string) {
    const comparison = await this.repo.findForOrg(orgId, comparisonId);
    if (!comparison) throw AppError.notFound('Comparison not found');
    return comparison;
  }

  /**
   * Runs (or retries) AI change detection. AI failures never throw out of here:
   * the comparison is marked FAILED with a readable reason, the new version stays PENDING_REVIEW,
   * and the user can retry. Only "not found" / "already running" are request errors.
   */
  async run(orgId: string, comparisonId: string) {
    const comparison = await this.get(orgId, comparisonId);
    if (comparison.status === 'COMPLETED') throw AppError.conflict('This comparison has already completed');

    const claimed = await this.repo.claimForRun(orgId, comparisonId, new Date(Date.now() - this.staleAfterMs));
    if (!claimed) throw AppError.conflict('This comparison is already running');

    const previousText = comparison.baseVersion.content;
    const currentText = comparison.targetVersion.content;
    try {
      const result = await this.ai.detectChanges({
        projectName: `${comparison.project.code} – ${comparison.project.name}`,
        previousText,
        currentText,
      });
      const changes = result.changes.map((c) => ({
        ...c,
        evidenceVerified: verifyEvidence(c, previousText, currentText),
      }));
      await this.repo.complete(comparison, changes, {
        model: result.model,
        promptTokens: result.usage?.promptTokens,
        completionTokens: result.usage?.completionTokens,
      });
    } catch (err) {
      const message = err instanceof AiProviderError ? err.message : 'Unexpected error while analysing documents';
      console.error(`[comparison ${comparisonId}] attempt failed:`, err instanceof Error ? err.message : err);
      await this.repo.markFailed(orgId, comparisonId, message);
    }
    return this.get(orgId, comparisonId);
  }
}
