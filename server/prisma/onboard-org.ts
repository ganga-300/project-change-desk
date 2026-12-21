/**
 * Onboard a new organisation without touching application code.
 *
 *   npm run org:onboard -- --slug gamma --name "Gamma" --color "#7a4b1f" --strategy strict \
 *     --reviewer reviewer@gamma.example --project "Project C" --project-name "Birch Park"
 *
 * The org's branding and approval policy are stored as data (Organization.config) and
 * validated by the same OrgConfigFactory the API uses. The initial reviewer's password
 * comes from ONBOARD_USER_PASSWORD (never a CLI argument, so it stays out of shell history).
 */
import 'dotenv/config';
import { parseArgs } from 'node:util';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { orgConfigSchema } from '../src/modules/organizations/orgConfig';

const { values } = parseArgs({
  options: {
    slug: { type: 'string' },
    name: { type: 'string' },
    color: { type: 'string', default: '#1f4e79' },
    strategy: { type: 'string', default: 'standard' },
    reviewer: { type: 'string' },
    project: { type: 'string' },
    'project-name': { type: 'string' },
  },
});

async function main() {
  if (!values.slug || !values.name || !values.reviewer) {
    throw new Error('Required: --slug, --name, --reviewer');
  }
  const password = process.env.ONBOARD_USER_PASSWORD;
  if (!password || password.length < 10) throw new Error('Set ONBOARD_USER_PASSWORD (min 10 chars)');

  // Same validation the API applies; an invalid colour or unknown strategy fails here.
  const config = orgConfigSchema.parse({
    branding: { displayName: values.name, primaryColor: values.color },
    approval: { strategy: values.strategy },
  });

  const prisma = new PrismaClient();
  try {
    const org = await prisma.organization.create({ data: { slug: values.slug, name: values.name, config } });
    await prisma.user.create({
      data: {
        orgId: org.id,
        email: values.reviewer.toLowerCase(),
        name: `${values.name} Reviewer`,
        role: 'REVIEWER',
        passwordHash: await bcrypt.hash(password, 10),
      },
    });
    if (values.project) {
      await prisma.project.create({
        data: { orgId: org.id, code: values.project, name: values['project-name'] ?? values.project },
      });
    }
    console.log(`Onboarded organisation "${values.name}" (${values.slug}) with strategy "${config.approval.strategy}"`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exitCode = 1;
});
