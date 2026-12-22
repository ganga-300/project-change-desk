import type { VersionStatus } from '@prisma/client';
import { AppError } from '../../lib/errors';
import { can } from '../../lib/permissions';
import type { AuthContext } from '../../types/express';
import type { ComparisonService } from '../comparisons/comparison.service';
import type { DocumentRepository } from './document.repository';
import { parseDocument } from './documentParser';

export class DocumentService {
  constructor(
    private readonly repo: DocumentRepository,
    private readonly comparisons: ComparisonService,
  ) {}

  async upload(auth: AuthContext, projectId: string, file: { originalname: string; buffer: Buffer } | undefined) {
    if (!file) throw AppError.badRequest('Attach a file in the "file" field');

    const project = await this.repo.findProject(auth.orgId, projectId);
    if (!project) throw AppError.notFound('Project not found');

    // One revision under review at a time keeps the comparison base unambiguous.
    const pending = await this.repo.findPendingVersion(auth.orgId, projectId);
    if (pending) {
      throw AppError.conflict(`Version ${pending.versionNumber} is still awaiting review. Finish that review first.`);
    }

    const parsed = await parseDocument(file);
    const { version, comparisonId } = await this.repo.createVersion({
      orgId: auth.orgId,
      projectId,
      uploadedById: auth.userId,
      fileName: parsed.fileName,
      mimeType: parsed.mimeType,
      originalFile: file.buffer,
      content: parsed.text,
    });

    // Analyse immediately; failures are recorded on the comparison, not thrown.
    const comparison = comparisonId ? await this.comparisons.run(auth.orgId, comparisonId) : null;
    return { version, comparison };
  }

  /** Text of a version. Roles outside the review see approved facts only. */
  async getVersion(auth: AuthContext, projectId: string, versionId: string) {
    const version = await this.repo.findVersion(auth.orgId, projectId, versionId);
    if (!version) throw AppError.notFound('Version not found');
    if (can(auth.role, 'review:read')) return version;
    assertApproved(version.status);
    return { ...version, content: version.approvedContent ?? version.content };
  }

  async getVersionFile(auth: AuthContext, projectId: string, versionId: string) {
    const file = await this.repo.findVersionFile(auth.orgId, projectId, versionId);
    if (!file) throw AppError.notFound('Version not found');
    if (can(auth.role, 'review:read')) return file;
    assertApproved(file.status);
    if (file.approvedContent === null) return file;
    // The original still contains the rejected changes, so these roles get the approved text instead.
    return { ...file, fileName: file.fileName.replace(/\.pdf$/i, '.txt'), mimeType: 'text/plain', originalFile: Buffer.from(file.approvedContent) };
  }
}

function assertApproved(status: VersionStatus) {
  if (status === 'PENDING_REVIEW' || status === 'REJECTED') throw AppError.forbidden('This version has not been approved');
}
