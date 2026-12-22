import { randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import type { Role, Department } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { signToken } from '../lib/jwt';
import {
  AiProviderError,
  type ChangeDetectionInput,
  type ChangeDetectionProvider,
  type ChangeDetectionResult,
  type DetectedChange,
} from '../modules/ai/changeDetection';

export const TEST_PASSWORD = 'integration-test-password';

/** Fake AI provider: returns canned changes, or fails on demand. No network, no cost. */
export class FakeAiProvider implements ChangeDetectionProvider {
  readonly name = 'fake';
  failWith: AiProviderError | null = null;
  calls = 0;
  constructor(public changes: DetectedChange[]) {}
  async detectChanges(_input: ChangeDetectionInput): Promise<ChangeDetectionResult> {
    this.calls += 1;
    if (this.failWith) throw this.failWith;
    return { changes: this.changes, model: 'fake-model', usage: { promptTokens: 10, completionTokens: 5 } };
  }
}

export const sampleChanges: DetectedChange[] = [
  {
    field: 'Entrance facade',
    oldValue: 'limestone',
    newValue: 'terracotta',
    oldEvidence: 'Entrance facade: limestone.',
    newEvidence: 'Entrance facade: terracotta.',
    departments: ['DESIGN', 'MARKETING'],
    suggestedAction: 'Update facade renders and brochure.',
    certainty: 'EXPLICIT',
    rationale: null,
  },
  {
    field: 'Clubhouse area',
    oldValue: '1,200 sqm',
    newValue: '1,350 sqm',
    oldEvidence: 'Clubhouse area: 1,200 sqm.',
    newEvidence: 'Clubhouse area: 1,350 sqm.',
    departments: ['SALES'],
    suggestedAction: 'Update amenity sheet.',
    certainty: 'INFERRED',
    rationale: 'Sales impact inferred from larger amenity area.',
  },
];

export const V1 = 'Project: Cedar Heights (fictional). Entrance facade: limestone. Clubhouse area: 1,200 sqm. Sales gallery opening: 15 March 2027. Apartment mix: 2 and 3 BHK.';
export const V2 = 'Project: Cedar Heights (fictional). Entrance facade: terracotta. Clubhouse area: 1,350 sqm. Sales gallery opening: 22 March 2027. Apartment mix: 2 and 3 BHK.';

export interface TestOrg {
  orgId: string;
  projectId: string;
  tokens: Record<'designer' | 'reviewer' | 'marketing', string>;
  emails: Record<'designer' | 'reviewer' | 'marketing', string>;
}

/** Creates an isolated, uniquely named organisation so tests never touch the seeded demo data. */
export async function createTestOrg(strategy: 'standard' | 'strict'): Promise<TestOrg> {
  const suffix = randomBytes(4).toString('hex');
  const org = await prisma.organization.create({
    data: { slug: `test-${suffix}`, name: `Test ${suffix}`, config: { approval: { strategy } } },
  });
  const passwordHash = await bcrypt.hash(TEST_PASSWORD, 4);
  const roles: Array<['designer' | 'reviewer' | 'marketing', Role, Department | null]> = [
    ['designer', 'DESIGNER', 'DESIGN'],
    ['reviewer', 'REVIEWER', null],
    ['marketing', 'MARKETING', 'MARKETING'],
  ];
  const tokens = {} as TestOrg['tokens'];
  const emails = {} as TestOrg['emails'];
  for (const [key, role, department] of roles) {
    const email = `${key}-${suffix}@test.example`;
    const user = await prisma.user.create({
      data: { orgId: org.id, email, name: `${key} ${suffix}`, role, department, passwordHash },
    });
    tokens[key] = signToken({ sub: user.id, orgId: org.id });
    emails[key] = email;
  }
  const project = await prisma.project.create({ data: { orgId: org.id, code: 'Project T', name: 'Test Tower' } });
  return { orgId: org.id, projectId: project.id, tokens, emails };
}

/** Deletes everything belonging to the given test organisations (children first). */
export async function deleteTestOrgs(orgIds: string[]) {
  const where = { orgId: { in: orgIds } };
  await prisma.notificationRead.deleteMany({ where: { notification: where } });
  await prisma.notification.deleteMany({ where });
  await prisma.materialFlag.deleteMany({ where });
  await prisma.material.deleteMany({ where });
  await prisma.reviewDecision.deleteMany({ where });
  await prisma.changeItem.deleteMany({ where });
  await prisma.comparison.deleteMany({ where });
  await prisma.project.updateMany({ where, data: { currentVersionId: null } });
  await prisma.documentVersion.deleteMany({ where });
  await prisma.project.deleteMany({ where });
  await prisma.user.deleteMany({ where });
  await prisma.organization.deleteMany({ where: { id: { in: orgIds } } });
}
