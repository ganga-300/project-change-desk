import type { PrismaClient } from '@prisma/client';
import { versionSummarySelect } from '../projects/project.repository';

export interface NewVersionData {
  orgId: string;
  projectId: string;
  uploadedById: string;
  fileName: string;
  mimeType: string;
  originalFile: Buffer;
  content: string;
}

/** Tenant-scoped access to document versions. Every method requires orgId. */
export class DocumentRepository {
  constructor(private readonly db: PrismaClient) {}

  findProject(orgId: string, projectId: string) {
    return this.db.project.findFirst({ where: { id: projectId, orgId } });
  }

  findPendingVersion(orgId: string, projectId: string) {
    return this.db.documentVersion.findFirst({
      where: { orgId, projectId, status: 'PENDING_REVIEW' },
      select: { versionNumber: true },
    });
  }

  findVersion(orgId: string, projectId: string, versionId: string) {
    return this.db.documentVersion.findFirst({
      where: { id: versionId, orgId, projectId },
      select: { ...versionSummarySelect, content: true, approvedContent: true },
    });
  }

  findVersionFile(orgId: string, projectId: string, versionId: string) {
    return this.db.documentVersion.findFirst({
      where: { id: versionId, orgId, projectId },
      select: { fileName: true, mimeType: true, originalFile: true, status: true, approvedContent: true },
    });
  }

  /**
   * Creates the next version atomically. The first version becomes the project's baseline;
   * later versions start PENDING_REVIEW with a comparison against the current approved version.
   * Previous versions are never modified. The (projectId, versionNumber) unique index
   * rejects concurrent uploads that race for the same number.
   */
  createVersion(data: NewVersionData) {
    return this.db.$transaction(async (tx) => {
      const project = await tx.project.findFirstOrThrow({ where: { id: data.projectId, orgId: data.orgId } });
      const last = await tx.documentVersion.findFirst({
        where: { projectId: data.projectId },
        orderBy: { versionNumber: 'desc' },
        select: { versionNumber: true },
      });
      const isBaseline = !project.currentVersionId;

      const version = await tx.documentVersion.create({
        data: {
          ...data,
          versionNumber: (last?.versionNumber ?? 0) + 1,
          sizeBytes: data.originalFile.length,
          originalFile: new Uint8Array(data.originalFile),
          status: isBaseline ? 'BASELINE' : 'PENDING_REVIEW',
        },
        select: versionSummarySelect,
      });

      if (isBaseline) {
        await tx.project.update({ where: { id: project.id }, data: { currentVersionId: version.id } });
        return { version, comparisonId: null };
      }

      const comparison = await tx.comparison.create({
        data: {
          orgId: data.orgId,
          projectId: data.projectId,
          baseVersionId: project.currentVersionId!,
          targetVersionId: version.id,
        },
      });
      return { version, comparisonId: comparison.id };
    });
  }
}
