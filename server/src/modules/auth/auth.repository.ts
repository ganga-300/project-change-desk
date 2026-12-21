import type { PrismaClient } from '@prisma/client';

export class AuthRepository {
  constructor(private readonly db: PrismaClient) {}

  findUserByEmail(email: string) {
    return this.db.user.findUnique({ where: { email }, include: { org: true } });
  }

  findUserWithOrg(userId: string) {
    return this.db.user.findUnique({ where: { id: userId }, include: { org: true } });
  }
}
