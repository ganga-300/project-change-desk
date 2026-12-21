import type { Request, Response } from 'express';
import { getAuth } from '../../middleware/authorize';
import type { AuthService } from './auth.service';

export class AuthController {
  constructor(private readonly service: AuthService) {}

  login = async (req: Request, res: Response) => {
    const { email, password } = req.body as { email: string; password: string };
    res.json(await this.service.login(email, password));
  };

  me = async (req: Request, res: Response) => {
    res.json(await this.service.me(getAuth(req).userId));
  };
}
