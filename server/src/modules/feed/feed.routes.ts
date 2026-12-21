import { Router, type Request, type Response } from 'express';
import { z } from 'zod';
import { idSchema } from '../../lib/schemas';
import { authenticate } from '../../middleware/authenticate';
import { getAuth, requirePermission } from '../../middleware/authorize';
import type { FeedRepository } from './feed.repository';

const querySchema = z.object({
  projectId: idSchema.optional(),
  department: z.enum(['DESIGN', 'MARKETING', 'SALES']).optional(),
});

/** Read-only feed; no business rules beyond tenant scoping, so the route talks to the repository directly. */
export function feedRoutes(repo: FeedRepository) {
  const router = Router();
  router.get('/', authenticate, requirePermission('feed:read'), async (req: Request, res: Response) => {
    const filter = querySchema.parse(req.query);
    res.json(await repo.listApproved(getAuth(req).orgId, filter));
  });
  return router;
}
