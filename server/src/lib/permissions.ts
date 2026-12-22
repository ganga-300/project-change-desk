import type { Role } from '@prisma/client';

/**
 * Single source of truth for who may do what. Routes declare the permission they need;
 * roles are mapped here, so a policy change is one line and is covered by tests.
 */
export const PERMISSIONS = {
  'project:read': ['DESIGNER', 'REVIEWER', 'MARKETING'],
  'document:upload': ['DESIGNER'],
  'comparison:run': ['DESIGNER', 'REVIEWER'],
  'change:review': ['REVIEWER'],
  'review:read': ['DESIGNER', 'REVIEWER'],
  'feed:read': ['DESIGNER', 'REVIEWER', 'MARKETING'],
  'notification:read': ['DESIGNER', 'REVIEWER', 'MARKETING'],
  'material:read': ['DESIGNER', 'REVIEWER', 'MARKETING'],
  'material:manage': ['MARKETING'],
} as const satisfies Record<string, readonly Role[]>;

export type Permission = keyof typeof PERMISSIONS;

export function can(role: Role, permission: Permission): boolean {
  return (PERMISSIONS[permission] as readonly Role[]).includes(role);
}

export function permissionsFor(role: Role): Permission[] {
  return (Object.keys(PERMISSIONS) as Permission[]).filter((p) => can(role, p));
}
