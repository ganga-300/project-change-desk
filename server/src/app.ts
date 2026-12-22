import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { corsOrigins } from './config/env';
import { buildContainer, type ContainerOverrides } from './container';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { authRoutes } from './modules/auth/auth.routes';
import { comparisonRoutes } from './modules/comparisons/comparison.routes';
import { documentRoutes } from './modules/documents/document.routes';
import { feedRoutes } from './modules/feed/feed.routes';
import { materialRoutes } from './modules/materials/material.routes';
import { notificationRoutes } from './modules/notifications/notification.routes';
import { projectRoutes } from './modules/projects/project.routes';
import { reviewRoutes } from './modules/reviews/review.routes';

/** Builds the Express app without starting a listener, so tests can mount it with overrides. */
export function createApp(overrides: ContainerOverrides = {}) {
  const c = buildContainer(overrides);
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', 1); // behind Render's proxy: needed for correct client IPs in rate limiting
  app.use(helmet());
  app.use(cors({ origin: corsOrigins }));
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/api/auth', authRoutes(c.authService));
  app.use('/api/projects/:projectId/versions', documentRoutes(c.documentService));
  app.use('/api/projects', projectRoutes(c.projectService));
  app.use('/api/comparisons', comparisonRoutes(c.comparisonService));
  app.use('/api', reviewRoutes(c.reviewService));
  app.use('/api/feed', feedRoutes(c.feedRepository));
  app.use('/api/notifications', notificationRoutes(c.notificationService));
  app.use('/api/materials', materialRoutes(c.materialService));

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
