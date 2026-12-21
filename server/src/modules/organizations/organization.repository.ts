import type { PrismaClient } from '@prisma/client';

export class OrganizationRepository {
  constructor(private readonly db: PrismaClient) {}

  findById(orgId: string) {
    return this.db.organization.findUnique({ where: { id: orgId } });
  }
}
