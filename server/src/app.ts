import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { corsOrigins } from './config/env';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { authRoutes } from './modules/auth/auth.routes';
import { projectRoutes } from './modules/projects/project.routes';

/** Builds the Express app without starting a listener, so tests can mount it directly. */
export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', 1); // behind Render's proxy: needed for correct client IPs in rate limiting
  app.use(helmet());
  app.use(cors({ origin: corsOrigins }));
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/api/auth', authRoutes());
  app.use('/api/projects', projectRoutes());

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
