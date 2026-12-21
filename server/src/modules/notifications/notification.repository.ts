import type { Department, Prisma, PrismaClient } from '@prisma/client';

export class NotificationRepository {
  constructor(private readonly db: PrismaClient) {}

  createForDepartments(data: { orgId: string; changeItemId: string; departments: Department[]; title: string; body: string }) {
    return this.db.notification.createMany({
      data: data.departments.map((department) => ({
        orgId: data.orgId,
        changeItemId: data.changeItemId,
        department,
        title: data.title,
        body: data.body,
      })),
    });
  }

  /** Users with a department see that department's alerts; reviewers (no department) see all in their org. */
  private scope(orgId: string, department: Department | null): Prisma.NotificationWhereInput {
    return department ? { orgId, department } : { orgId };
  }

  list(orgId: string, department: Department | null, userId: string) {
    return this.db.notification.findMany({
      where: this.scope(orgId, department),
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: {
        reads: { where: { userId }, select: { readAt: true } },
        changeItem: { select: { id: true, project: { select: { id: true, code: true, name: true } } } },
      },
    });
  }

  countUnread(orgId: string, department: Department | null, userId: string) {
    return this.db.notification.count({ where: { ...this.scope(orgId, department), reads: { none: { userId } } } });
  }

  findVisible(orgId: string, department: Department | null, notificationId: string) {
    return this.db.notification.findFirst({ where: { ...this.scope(orgId, department), id: notificationId } });
  }

  markRead(notificationId: string, userId: string) {
    return this.db.notificationRead.upsert({
      where: { notificationId_userId: { notificationId, userId } },
      update: {},
      create: { notificationId, userId },
    });
  }

  async markAllRead(orgId: string, department: Department | null, userId: string) {
    const unread = await this.db.notification.findMany({
      where: { ...this.scope(orgId, department), reads: { none: { userId } } },
      select: { id: true },
    });
    await this.db.notificationRead.createMany({
      data: unread.map((n) => ({ notificationId: n.id, userId })),
      skipDuplicates: true,
    });
    return unread.length;
  }
}
