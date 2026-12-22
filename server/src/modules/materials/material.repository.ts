import type { Department, MaterialType, PrismaClient } from '@prisma/client';

export interface NewMaterial {
  projectId: string;
  name: string;
  type: MaterialType;
  department: Department;
  url: string | null;
  facts: string[];
}

export class MaterialRepository {
  constructor(private readonly db: PrismaClient) {}

  list(orgId: string, projectId?: string) {
    return this.db.material.findMany({
      where: { orgId, projectId, archivedAt: null },
      orderBy: [{ project: { code: 'asc' } }, { name: 'asc' }],
      include: {
        project: { select: { id: true, code: true, name: true } },
        flags: {
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            dueAt: true,
            createdAt: true,
            resolvedAt: true,
            resolvedBy: { select: { id: true, name: true } },
            changeItem: { select: { id: true, field: true, oldValue: true, newValue: true } },
          },
        },
      },
    });
  }

  findProject(orgId: string, projectId: string) {
    return this.db.project.findFirst({
      where: { id: projectId, orgId },
      select: {
        id: true,
        currentVersion: { select: { content: true, approvedContent: true } },
        changes: { where: { status: 'APPROVED' }, select: { field: true }, orderBy: { createdAt: 'desc' }, take: 200 },
      },
    });
  }

  findActive(orgId: string, materialId: string) {
    return this.db.material.findFirst({ where: { id: materialId, orgId, archivedAt: null }, select: { id: true } });
  }

  create(orgId: string, createdById: string, data: NewMaterial) {
    return this.db.material.create({ data: { ...data, orgId, createdById }, select: { id: true } });
  }

  /** What the approval subscriber needs: the org's settings and the project's materials. */
  findOrg(orgId: string) {
    return this.db.organization.findUniqueOrThrow({ where: { id: orgId } });
  }

  listFacts(orgId: string, projectId: string) {
    return this.db.material.findMany({ where: { orgId, projectId, archivedAt: null }, select: { id: true, facts: true } });
  }

  /** Safe to repeat: one flag per material and change. */
  flag(orgId: string, changeItemId: string, materialIds: string[], dueAt: Date) {
    return this.db.materialFlag.createMany({
      data: materialIds.map((materialId) => ({ orgId, changeItemId, materialId, dueAt })),
      skipDuplicates: true,
    });
  }

  async resolve(orgId: string, materialId: string, flagIds: string[], userId: string) {
    const res = await this.db.materialFlag.updateMany({
      where: { orgId, materialId, id: { in: flagIds }, resolvedAt: null },
      data: { resolvedAt: new Date(), resolvedById: userId },
    });
    return res.count;
  }

  async archive(orgId: string, materialId: string) {
    const res = await this.db.material.updateMany({ where: { id: materialId, orgId, archivedAt: null }, data: { archivedAt: new Date() } });
    return res.count;
  }
}
