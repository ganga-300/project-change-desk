import type { Request, RequestHandler } from 'express';
import { AppError } from '../lib/errors';
import { can, type Permission } from '../lib/permissions';
import type { AuthContext } from '../types/express';

/** Route guard: the authenticated user's role must grant the permission (enforced server-side). */
export function requirePermission(permission: Permission): RequestHandler {
  return (req, _res, next) => {
    const auth = req.auth;
    if (!auth) throw AppError.unauthorized();
    if (!can(auth.role, permission)) {
      throw AppError.forbidden(`Your role (${auth.role.toLowerCase()}) cannot perform this action`);
    }
    next();
  };
}

/** Typed accessor for controllers that run after `authenticate`. */
export function getAuth(req: Request): AuthContext {
  if (!req.auth) throw AppError.unauthorized();
  return req.auth;
}
