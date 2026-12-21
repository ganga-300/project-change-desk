import type { RequestHandler } from 'express';
import { AppError } from '../lib/errors';
import { verifyToken } from '../lib/jwt';
import { prisma } from '../lib/prisma';

/**
 * Verifies the Bearer token, then reloads the user from the database so a deleted user or a
 * changed role takes effect immediately. The tenant (orgId) is taken from the user row,
 * and must match the token; nothing about identity or tenant is read from the request body/URL.
 */
export const authenticate: RequestHandler = async (req, _res, next) => {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) throw AppError.unauthorized();

  let payload;
  try {
    payload = verifyToken(header.slice('Bearer '.length));
  } catch {
    throw AppError.unauthorized('Session expired or invalid. Please sign in again.');
  }

  const user = await prisma.user.findUnique({ where: { id: payload.sub } });
  if (!user || user.orgId !== payload.orgId) throw AppError.unauthorized();

  req.auth = {
    userId: user.id,
    orgId: user.orgId,
    role: user.role,
    department: user.department,
    name: user.name,
    email: user.email,
  };
  next();
};
