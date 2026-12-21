import { Router, type Request, type Response } from 'express';
import { z } from 'zod';
import { idSchema } from '../../lib/schemas';
import { authenticate } from '../../middleware/authenticate';
import { getAuth, requirePermission } from '../../middleware/authorize';
import { validateParams } from '../../middleware/validate';
import type { NotificationService } from './notification.service';

export function notificationRoutes(service: NotificationService) {
  const router = Router();
  router.use(authenticate, requirePermission('notification:read'));
  router.get('/', async (req: Request, res: Response) => {
    res.json(await service.list(getAuth(req)));
  });
  router.post('/read-all', async (req: Request, res: Response) => {
    res.json(await service.markAllRead(getAuth(req)));
  });
  router.post('/:notificationId/read', validateParams(z.object({ notificationId: idSchema })), async (req: Request, res: Response) => {
    await service.markRead(getAuth(req), String(req.params.notificationId));
    res.status(204).end();
  });
  return router;
}
