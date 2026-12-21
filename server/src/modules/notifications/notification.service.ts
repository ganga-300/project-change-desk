import { AppError } from '../../lib/errors';
import type { AuthContext } from '../../types/express';
import type { NotificationRepository } from './notification.repository';

export class NotificationService {
  constructor(private readonly repo: NotificationRepository) {}

  async list(auth: AuthContext) {
    const [items, unreadCount] = await Promise.all([
      this.repo.list(auth.orgId, auth.department, auth.userId),
      this.repo.countUnread(auth.orgId, auth.department, auth.userId),
    ]);
    return {
      unreadCount,
      items: items.map(({ reads, ...n }) => ({ ...n, read: reads.length > 0 })),
    };
  }

  async markRead(auth: AuthContext, notificationId: string) {
    const n = await this.repo.findVisible(auth.orgId, auth.department, notificationId);
    if (!n) throw AppError.notFound('Notification not found');
    await this.repo.markRead(n.id, auth.userId);
  }

  async markAllRead(auth: AuthContext) {
    return { marked: await this.repo.markAllRead(auth.orgId, auth.department, auth.userId) };
  }
}
