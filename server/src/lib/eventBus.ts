import type { Department } from '@prisma/client';

/** Domain events published by the workflow. */
export interface DomainEvents {
  'change.approved': {
    orgId: string;
    changeItemId: string;
    projectId: string;
    projectCode: string;
    projectName: string;
    field: string;
    oldValue: string | null;
    newValue: string | null;
    departments: Department[];
    suggestedAction: string;
    reviewerName: string;
  };
}

type Handler<E extends keyof DomainEvents> = (payload: DomainEvents[E]) => Promise<void> | void;

/**
 * Observer pattern: the review workflow publishes "change.approved" without knowing who listens.
 * Subscribers create in-app alerts and flag outdated materials; email/Slack/webhooks could subscribe later
 * without touching ReviewService.
 *
 * Handlers run after the approval is committed. A failing handler is logged and does not undo
 * the approval (for guaranteed delivery at scale, use a transactional outbox / queue instead).
 */
export class EventBus {
  private readonly handlers = new Map<keyof DomainEvents, Handler<keyof DomainEvents>[]>();

  on<E extends keyof DomainEvents>(event: E, handler: Handler<E>): void {
    const list = this.handlers.get(event) ?? [];
    list.push(handler as Handler<keyof DomainEvents>);
    this.handlers.set(event, list);
  }

  async emit<E extends keyof DomainEvents>(event: E, payload: DomainEvents[E]): Promise<void> {
    const results = await Promise.allSettled((this.handlers.get(event) ?? []).map((h) => h(payload)));
    for (const r of results) {
      if (r.status === 'rejected') console.error(`[event ${event}] handler failed:`, r.reason);
    }
  }
}
