import type { RequestHandler } from 'express';
import type { ZodType } from 'zod';

/** Validates and replaces req.body with the parsed value. ZodErrors become 400s in errorHandler. */
export function validateBody(schema: ZodType): RequestHandler {
  return (req, _res, next) => {
    req.body = schema.parse(req.body);
    next();
  };
}

/** Validates route params (e.g. id format) before any database access. */
export function validateParams(schema: ZodType): RequestHandler {
  return (req, _res, next) => {
    schema.parse(req.params);
    next();
  };
}
