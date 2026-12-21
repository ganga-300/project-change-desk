import type { Request, Response } from 'express';
import { getAuth } from '../../middleware/authorize';
import type { DecisionInput, ReviewService } from './review.service';

export class ReviewController {
  constructor(private readonly service: ReviewService) {}

  decide = async (req: Request, res: Response) => {
    res.json(await this.service.decide(getAuth(req), String(req.params.changeId), req.body as DecisionInput));
  };

  closeWithoutChanges = async (req: Request, res: Response) => {
    res.json(await this.service.closeWithoutChanges(getAuth(req), String(req.params.comparisonId), req.body as DecisionInput));
  };

  queue = async (req: Request, res: Response) => {
    res.json(await this.service.queue(getAuth(req).orgId));
  };

  history = async (req: Request, res: Response) => {
    res.json(await this.service.history(getAuth(req).orgId));
  };
}
