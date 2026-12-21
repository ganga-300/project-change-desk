import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { idSchema } from '../../lib/schemas';
import { authenticate } from '../../middleware/authenticate';
import { requirePermission } from '../../middleware/authorize';
import { validateParams } from '../../middleware/validate';
import { ComparisonController } from './comparison.controller';
import type { ComparisonService } from './comparison.service';

export function comparisonRoutes(service: ComparisonService) {
  const controller = new ComparisonController(service);
  const params = validateParams(z.object({ comparisonId: idSchema }));
  // Caps AI spend from repeated retries.
  const retryLimiter = rateLimit({ windowMs: 60 * 1000, limit: 5, standardHeaders: 'draft-7', legacyHeaders: false });
  const router = Router();
  router.use(authenticate);
  router.get('/:comparisonId', requirePermission('review:read'), params, controller.get);
  router.post('/:comparisonId/retry', requirePermission('comparison:run'), retryLimiter, params, controller.retry);
  return router;
}
