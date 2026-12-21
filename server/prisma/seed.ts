/**
 * Seeds the exact synthetic data from the assignment brief.
 * Idempotent: safe to run repeatedly (upserts by unique keys).
 *
 * Demo password comes from SEED_DEMO_PASSWORD. It is required in production;
 * a local-only fallback is used in development so `npm run db:seed` works out of the box.
 */
import 'dotenv/config';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import { PrismaClient, Role, Department, VersionStatus } from '@prisma/client';

const prisma = new PrismaClient();

const DEV_FALLBACK_PASSWORD = 'ChangeDesk-Demo-2027';

function demoPassword(): string {
  const fromEnv = process.env.SEED_DEMO_PASSWORD;
  if (fromEnv && fromEnv.length >= 10) return fromEnv;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('SEED_DEMO_PASSWORD (min 10 chars) is required when seeding production');
  }
  console.warn('SEED_DEMO_PASSWORD not set: using the local development fallback password');
  return DEV_FALLBACK_PASSWORD;
}

// Organisation configuration lives in data, not code. Onboarding a new org = one new row like these.
const organizations = [
  {
    slug: 'alpha',
    name: 'Alpha',
    config: {
      branding: { displayName: 'Alpha', shortName: 'AL', primaryColor: '#1f4e79' },
      approval: { strategy: 'standard' }, // comment required only when rejecting
    },
  },
  {
    slug: 'beta',
    name: 'Beta',
    config: {
      branding: { displayName: 'Beta', shortName: 'BE', primaryColor: '#2f5d50' },
      approval: { strategy: 'strict' }, // comment required for every decision
    },
  },
];

const users = [
  { org: 'alpha', email: 'designer@alpha.example', name: 'Alpha Designer', role: Role.DESIGNER, department: Department.DESIGN },
  { org: 'alpha', email: 'reviewer@alpha.example', name: 'Alpha Reviewer', role: Role.REVIEWER, department: null },
  { org: 'alpha', email: 'marketing@alpha.example', name: 'Alpha Marketing', role: Role.MARKETING, department: Department.MARKETING },
  { org: 'beta', email: 'reviewer@beta.example', name: 'Beta Reviewer', role: Role.REVIEWER, department: null },
];

const projects = [
  { org: 'alpha', code: 'Project A', name: 'Cedar Heights' },
  { org: 'beta', code: 'Project B', name: 'Maple Court' },
];

const sampleDir = path.resolve(__dirname, '../../sample-data');

async function main() {
  const passwordHash = await bcrypt.hash(demoPassword(), 10);
  const orgIds: Record<string, string> = {};

  for (const o of organizations) {
    const org = await prisma.organization.upsert({
      where: { slug: o.slug },
      update: { name: o.name, config: o.config },
      create: o,
    });
    orgIds[o.slug] = org.id;
  }

  for (const u of users) {
    await prisma.user.upsert({
      where: { email: u.email },
      update: { name: u.name, role: u.role, department: u.department, passwordHash, orgId: orgIds[u.org] },
      create: { email: u.email, name: u.name, role: u.role, department: u.department, passwordHash, orgId: orgIds[u.org] },
    });
  }

  const projectIds: Record<string, string> = {};
  for (const p of projects) {
    const project = await prisma.project.upsert({
      where: { orgId_code: { orgId: orgIds[p.org], code: p.code } },
      update: { name: p.name },
      create: { orgId: orgIds[p.org], code: p.code, name: p.name },
    });
    projectIds[p.code] = project.id;
  }

  // Alpha Project A starts empty: the demo uploads Version 1 and Version 2 live.
  // Beta Project B gets Version 1 as a seed import (the brief defines no Beta designer account).
  const betaProjectId = projectIds['Project B'];
  const existing = await prisma.documentVersion.findUnique({
    where: { projectId_versionNumber: { projectId: betaProjectId, versionNumber: 1 } },
  });
  if (!existing) {
    const fileName = 'beta-project-b-v1.txt';
    const bytes = readFileSync(path.join(sampleDir, fileName));
    const version = await prisma.documentVersion.create({
      data: {
        orgId: orgIds.beta,
        projectId: betaProjectId,
        versionNumber: 1,
        fileName,
        mimeType: 'text/plain',
        sizeBytes: bytes.length,
        originalFile: bytes,
        content: bytes.toString('utf8').trim(),
        status: VersionStatus.BASELINE,
        uploadedById: null,
      },
    });
    await prisma.project.update({ where: { id: betaProjectId }, data: { currentVersionId: version.id } });
  }

  console.log('Seed complete:', {
    organizations: organizations.map((o) => o.slug),
    users: users.map((u) => u.email),
    projects: projects.map((p) => `${p.org}/${p.code} (${p.name})`),
  });
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
