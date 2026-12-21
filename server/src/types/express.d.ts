import type { Department, Role } from '@prisma/client';

export interface AuthContext {
  userId: string;
  orgId: string;
  role: Role;
  department: Department | null;
  name: string;
  email: string;
}

declare global {
  namespace Express {
    interface Request {
      /** Set by `authenticate`. orgId always comes from the verified token + DB, never from the client. */
      auth?: AuthContext;
    }
  }
}
