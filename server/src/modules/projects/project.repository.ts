import type { PrismaClient } from '@prisma/client';

// Version metadata only: never send stored file bytes in list responses.
export const versionSummarySelect = {
  id: true,
  versionNumber: true,
  fileName: true,
  mimeType: true,
  sizeBytes: true,
  status: true,
  uploadedAt: true,
  uploadedBy: { select: { id: true, name: true } },
} as const;

/**
 * Repository pattern: all project queries live here, and every method takes orgId.
 * There is deliberately no "find by id" without an org filter, so tenant isolation
 * is enforced at the data-access layer, not only in controllers.
 */
export class ProjectRepository {
  constructor(private readonly db: PrismaClient) {}

  listForOrg(orgId: string) {
    return this.db.project.findMany({
      where: { orgId },
      orderBy: { code: 'asc' },
      include: {
        currentVersion: { select: versionSummarySelect },
        _count: { select: { versions: true } },
        changes: { where: { status: 'PENDING' }, select: { id: true } },
      },
    });
  }

  findForOrg(orgId: string, projectId: string) {
    return this.db.project.findFirst({
      where: { id: projectId, orgId },
      include: {
        currentVersion: { select: versionSummarySelect },
        versions: { select: versionSummarySelect, orderBy: { versionNumber: 'desc' } },
        comparisons: {
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            status: true,
            attempts: true,
            lastError: true,
            createdAt: true,
            completedAt: true,
            baseVersion: { select: { versionNumber: true } },
            targetVersion: { select: { versionNumber: true } },
            _count: { select: { changes: true } },
          },
        },
      },
    });
  }
}
