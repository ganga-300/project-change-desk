import { Router } from 'express';
import { z } from 'zod';
import { idSchema } from '../../lib/schemas';
import { authenticate } from '../../middleware/authenticate';
import { requirePermission } from '../../middleware/authorize';
import { validateBody, validateParams } from '../../middleware/validate';
import { ReviewController } from './review.controller';
import type { ReviewService } from './review.service';

const decisionSchema = z.object({
  decision: z.enum(['APPROVED', 'REJECTED']),
  comment: z.string().trim().max(1000).nullish(),
});

export function reviewRoutes(service: ReviewService) {
  const controller = new ReviewController(service);
  // Mounted at /api, so authenticate is applied per route (a router-level use() would also catch
  // unrelated /api requests passing through this router).
  const router = Router();

  router.get('/reviews/queue', authenticate, requirePermission('review:read'), controller.queue);
  router.get('/reviews/history', authenticate, requirePermission('review:read'), controller.history);
  router.post(
    '/changes/:changeId/decision',
    authenticate,
    requirePermission('change:review'),
    validateParams(z.object({ changeId: idSchema })),
    validateBody(decisionSchema),
    controller.decide,
  );
  router.post(
    '/comparisons/:comparisonId/close',
    authenticate,
    requirePermission('change:review'),
    validateParams(z.object({ comparisonId: idSchema })),
    validateBody(decisionSchema),
    controller.closeWithoutChanges,
  );
  return router;
}
