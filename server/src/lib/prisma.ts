import { PrismaClient } from '@prisma/client';

/**
 * Singleton pattern: one PrismaClient (and one connection pool) per process.
 * `tsx watch` re-evaluates modules on reload, so in development the instance is cached
 * on globalThis to avoid exhausting Neon's connection limit.
 */
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma: PrismaClient = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}
