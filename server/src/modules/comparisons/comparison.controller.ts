import type { Request, Response } from 'express';
import { getAuth } from '../../middleware/authorize';
import type { ComparisonService } from './comparison.service';

export class ComparisonController {
  constructor(private readonly service: ComparisonService) {}

  get = async (req: Request, res: Response) => {
    res.json(await this.service.get(getAuth(req).orgId, String(req.params.comparisonId)));
  };

  retry = async (req: Request, res: Response) => {
    res.json(await this.service.run(getAuth(req).orgId, String(req.params.comparisonId)));
  };
}
