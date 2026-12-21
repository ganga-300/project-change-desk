import { Router } from 'express';
import { z } from 'zod';
import { idSchema } from '../../lib/schemas';
import { authenticate } from '../../middleware/authenticate';
import { requirePermission } from '../../middleware/authorize';
import { validateParams } from '../../middleware/validate';
import { ProjectController } from './project.controller';
import type { ProjectService } from './project.service';

export function projectRoutes(service: ProjectService) {
  const controller = new ProjectController(service);
  const router = Router();
  router.use(authenticate, requirePermission('project:read'));
  router.get('/', controller.list);
  router.get('/:projectId', validateParams(z.object({ projectId: idSchema })), controller.get);
  return router;
}
