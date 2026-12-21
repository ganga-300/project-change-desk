import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../lib/prisma';
import { idSchema } from '../../lib/schemas';
import { authenticate } from '../../middleware/authenticate';
import { requirePermission } from '../../middleware/authorize';
import { validateParams } from '../../middleware/validate';
import { ProjectController } from './project.controller';
import { ProjectRepository } from './project.repository';
import { ProjectService } from './project.service';

export function projectRoutes() {
  const controller = new ProjectController(new ProjectService(new ProjectRepository(prisma)));
  const router = Router();
  router.use(authenticate, requirePermission('project:read'));
  router.get('/', controller.list);
  router.get('/:projectId', validateParams(z.object({ projectId: idSchema })), controller.get);
  return router;
}
