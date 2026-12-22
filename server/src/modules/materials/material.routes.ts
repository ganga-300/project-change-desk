import { Router, type Request, type Response } from 'express';
import { z } from 'zod';
import { idSchema } from '../../lib/schemas';
import { authenticate } from '../../middleware/authenticate';
import { getAuth, requirePermission } from '../../middleware/authorize';
import { validateBody, validateParams } from '../../middleware/validate';
import type { MaterialService } from './material.service';

const createSchema = z.object({
  projectId: idSchema,
  name: z.string().trim().min(1, 'Enter a name').max(120),
  type: z.enum(['BROCHURE', 'SALES_DECK', 'WEB_PAGE', 'RENDER', 'OTHER']),
  department: z.enum(['DESIGN', 'MARKETING', 'SALES']),
  // http(s) only: the link is rendered in the app, so javascript: and similar must never be stored.
  url: z.url({ protocol: /^https?$/, error: 'Enter a link starting with http:// or https://' }).max(500).nullish().transform((v) => v ?? null),
  facts: z.array(z.string().trim().min(1).max(80)).min(1, 'Choose at least one fact this material states').max(30),
});
const updatedSchema = z.object({ flagIds: z.array(idSchema).min(1).max(200) });
const params = validateParams(z.object({ materialId: idSchema }));

export function materialRoutes(service: MaterialService) {
  const router = Router();
  router.use(authenticate, requirePermission('material:read'));

  router.get('/', async (req: Request, res: Response) => {
    const { projectId } = z.object({ projectId: idSchema.optional() }).parse(req.query);
    res.json(await service.list(getAuth(req).orgId, projectId));
  });
  router.get('/facts', async (req: Request, res: Response) => {
    const { projectId } = z.object({ projectId: idSchema }).parse(req.query);
    res.json(await service.suggestFacts(getAuth(req).orgId, projectId));
  });
  router.post('/', requirePermission('material:manage'), validateBody(createSchema), async (req: Request, res: Response) => {
    res.status(201).json(await service.create(getAuth(req), req.body));
  });
  router.post('/:materialId/updated', requirePermission('material:manage'), params, validateBody(updatedSchema), async (req: Request, res: Response) => {
    res.json(await service.markUpdated(getAuth(req), String(req.params.materialId), req.body.flagIds));
  });
  router.delete('/:materialId', requirePermission('material:manage'), params, async (req: Request, res: Response) => {
    await service.archive(getAuth(req), String(req.params.materialId));
    res.status(204).end();
  });
  return router;
}
