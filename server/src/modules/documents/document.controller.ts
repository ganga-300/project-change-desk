import type { Request, Response } from 'express';
import { getAuth } from '../../middleware/authorize';
import type { DocumentService } from './document.service';

export class DocumentController {
  constructor(private readonly service: DocumentService) {}

  upload = async (req: Request, res: Response) => {
    const result = await this.service.upload(getAuth(req), String(req.params.projectId), req.file);
    res.status(201).json(result);
  };

  getVersion = async (req: Request, res: Response) => {
    const { orgId } = getAuth(req);
    res.json(await this.service.getVersion(orgId, String(req.params.projectId), String(req.params.versionId)));
  };

  download = async (req: Request, res: Response) => {
    const { orgId } = getAuth(req);
    const file = await this.service.getVersionFile(orgId, String(req.params.projectId), String(req.params.versionId));
    res.setHeader('Content-Type', file.mimeType);
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(file.fileName)}"`);
    res.send(Buffer.from(file.originalFile));
  };
}
