import { z } from 'zod';

/** Prisma cuid-style ids. Rejecting malformed ids early keeps junk out of queries. */
export const idSchema = z.string().regex(/^[a-z0-9]{20,40}$/i, 'Invalid id');
