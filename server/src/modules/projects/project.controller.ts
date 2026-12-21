import type { Request, Response } from 'express';
import { getAuth } from '../../middleware/authorize';
import type { ProjectService } from './project.service';

export class ProjectController {
  constructor(private readonly service: ProjectService) {}

  list = async (req: Request, res: Response) => {
    res.json(await this.service.list(getAuth(req).orgId));
  };

  get = async (req: Request, res: Response) => {
    res.json(await this.service.get(getAuth(req).orgId, String(req.params.projectId)));
  };
}
