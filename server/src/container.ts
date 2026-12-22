import type { PrismaClient } from '@prisma/client';
import { env } from './config/env';
import { EventBus } from './lib/eventBus';
import { prisma } from './lib/prisma';
import type { ChangeDetectionProvider } from './modules/ai/changeDetection';
import { OpenAiChangeDetectionAdapter } from './modules/ai/openAiAdapter';
import { AuthRepository } from './modules/auth/auth.repository';
import { AuthService } from './modules/auth/auth.service';
import { ComparisonRepository } from './modules/comparisons/comparison.repository';
import { ComparisonService } from './modules/comparisons/comparison.service';
import { DocumentRepository } from './modules/documents/document.repository';
import { DocumentService } from './modules/documents/document.service';
import { FeedRepository } from './modules/feed/feed.repository';
import { MaterialRepository } from './modules/materials/material.repository';
import { MaterialService } from './modules/materials/material.service';
import { registerMaterialSubscriber } from './modules/materials/material.subscriber';
import { NotificationRepository } from './modules/notifications/notification.repository';
import { NotificationService } from './modules/notifications/notification.service';
import { registerNotificationSubscriber } from './modules/notifications/notification.subscriber';
import { ProjectRepository } from './modules/projects/project.repository';
import { ProjectService } from './modules/projects/project.service';
import { ReviewRepository } from './modules/reviews/review.repository';
import { ReviewService } from './modules/reviews/review.service';

export interface ContainerOverrides {
  db?: PrismaClient;
  aiProvider?: ChangeDetectionProvider;
}

/**
 * Composition root (dependency injection without a framework): the only place that knows
 * which concrete classes are used. Tests pass overrides, e.g. a fake AI provider.
 */
export function buildContainer(overrides: ContainerOverrides = {}) {
  const db = overrides.db ?? prisma;
  const aiProvider =
    overrides.aiProvider ??
    new OpenAiChangeDetectionAdapter({
      apiKey: env.AI_API_KEY,
      baseURL: env.AI_BASE_URL,
      model: env.AI_MODEL,
      timeoutMs: env.AI_TIMEOUT_MS,
      reasoningEffort: env.AI_REASONING_EFFORT,
    });

  const comparisonService = new ComparisonService(
    new ComparisonRepository(db),
    aiProvider,
    env.AI_TIMEOUT_MS * 3, // a PROCESSING run older than this is considered stuck and may be retried
  );

  // Observer wiring: approvals publish events; alerts and the materials tracker listen independently.
  const events = new EventBus();
  const notificationRepository = new NotificationRepository(db);
  registerNotificationSubscriber(events, notificationRepository);
  const materialService = new MaterialService(new MaterialRepository(db));
  registerMaterialSubscriber(events, materialService);

  return {
    events,
    authService: new AuthService(new AuthRepository(db)),
    projectService: new ProjectService(new ProjectRepository(db)),
    comparisonService,
    documentService: new DocumentService(new DocumentRepository(db), comparisonService),
    reviewService: new ReviewService(new ReviewRepository(db), events),
    notificationService: new NotificationService(notificationRepository),
    feedRepository: new FeedRepository(db),
    materialService,
  };
}

export type Container = ReturnType<typeof buildContainer>;
