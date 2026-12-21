import type { PrismaClient } from '@prisma/client';
import { env } from './config/env';
import { prisma } from './lib/prisma';
import type { ChangeDetectionProvider } from './modules/ai/changeDetection';
import { OpenAiChangeDetectionAdapter } from './modules/ai/openAiAdapter';
import { AuthRepository } from './modules/auth/auth.repository';
import { AuthService } from './modules/auth/auth.service';
import { ComparisonRepository } from './modules/comparisons/comparison.repository';
import { ComparisonService } from './modules/comparisons/comparison.service';
import { DocumentRepository } from './modules/documents/document.repository';
import { DocumentService } from './modules/documents/document.service';
import { ProjectRepository } from './modules/projects/project.repository';
import { ProjectService } from './modules/projects/project.service';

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

  return {
    authService: new AuthService(new AuthRepository(db)),
    projectService: new ProjectService(new ProjectRepository(db)),
    comparisonService,
    documentService: new DocumentService(new DocumentRepository(db), comparisonService),
  };
}

export type Container = ReturnType<typeof buildContainer>;
