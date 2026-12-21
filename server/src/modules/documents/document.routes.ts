import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { env } from '../../config/env';
import { idSchema } from '../../lib/schemas';
import { authenticate } from '../../middleware/authenticate';
import { requirePermission } from '../../middleware/authorize';
import { validateParams } from '../../middleware/validate';
import { DocumentController } from './document.controller';
import type { DocumentService } from './document.service';

// Files are held in memory (small text documents) and stored in PostgreSQL, so nothing touches local disk.
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: env.MAX_UPLOAD_BYTES, files: 1 } });

/** Mounted at /api/projects/:projectId/versions */
export function documentRoutes(service: DocumentService) {
  const controller = new DocumentController(service);
  const router = Router({ mergeParams: true });
  const projectParams = validateParams(z.object({ projectId: idSchema }));
  const versionParams = validateParams(z.object({ projectId: idSchema, versionId: idSchema }));

  router.use(authenticate);
  // Role check runs BEFORE multer reads the body, so non-designers are rejected without uploading.
  router.post('/', requirePermission('document:upload'), projectParams, upload.single('file'), controller.upload);
  router.get('/:versionId', requirePermission('project:read'), versionParams, controller.getVersion);
  router.get('/:versionId/file', requirePermission('project:read'), versionParams, controller.download);
  return router;
}
