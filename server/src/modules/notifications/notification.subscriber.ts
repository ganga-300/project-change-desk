import type { EventBus } from '../../lib/eventBus';
import type { NotificationRepository } from './notification.repository';

/** Observer: turns approved changes into one in-app alert per affected department. */
export function registerNotificationSubscriber(bus: EventBus, repo: NotificationRepository) {
  bus.on('change.approved', async (e) => {
    const from = e.oldValue ?? '(not stated)';
    const to = e.newValue ?? '(removed)';
    await repo.createForDepartments({
      orgId: e.orgId,
      changeItemId: e.changeItemId,
      departments: e.departments,
      title: `${e.projectCode} ${e.projectName}: ${e.field} changed`,
      body: `${from} → ${to}. Approved by ${e.reviewerName}. Suggested action: ${e.suggestedAction}`,
    });
  });
}
