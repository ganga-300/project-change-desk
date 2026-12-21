import bcrypt from 'bcryptjs';
import type { Organization, User } from '@prisma/client';
import { AppError } from '../../lib/errors';
import { signToken } from '../../lib/jwt';
import { permissionsFor } from '../../lib/permissions';
import { OrgConfigFactory } from '../organizations/orgConfig';
import type { AuthRepository } from './auth.repository';

// Compared against when the email is unknown, so response time does not reveal which emails exist.
const DUMMY_HASH = bcrypt.hashSync('timing-equaliser-not-a-password', 10);

export class AuthService {
  constructor(private readonly repo: AuthRepository) {}

  async login(email: string, password: string) {
    const user = await this.repo.findUserByEmail(email.toLowerCase());
    const valid = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
    if (!user || !valid) throw AppError.unauthorized('Invalid email or password');

    const token = signToken({ sub: user.id, orgId: user.orgId });
    return { token, session: this.toSession(user, user.org) };
  }

  async me(userId: string) {
    const user = await this.repo.findUserWithOrg(userId);
    if (!user) throw AppError.unauthorized();
    return this.toSession(user, user.org);
  }

  private toSession(user: User, org: Organization) {
    return {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department,
        permissions: permissionsFor(user.role),
      },
      organization: OrgConfigFactory.toPublic(OrgConfigFactory.create(org)),
    };
  }
}
