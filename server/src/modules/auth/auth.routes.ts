import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { prisma } from '../../lib/prisma';
import { authenticate } from '../../middleware/authenticate';
import { validateBody } from '../../middleware/validate';
import { AuthController } from './auth.controller';
import { AuthRepository } from './auth.repository';
import { AuthService } from './auth.service';

const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(200),
});

// Basic brute-force protection on the login endpoint.
const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: 'draft-7', legacyHeaders: false });

export function authRoutes() {
  const controller = new AuthController(new AuthService(new AuthRepository(prisma)));
  const router = Router();
  router.post('/login', loginLimiter, validateBody(loginSchema), controller.login);
  router.get('/me', authenticate, controller.me);
  return router;
}
