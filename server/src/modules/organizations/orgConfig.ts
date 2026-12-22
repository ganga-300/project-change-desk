import { z } from 'zod';
import { approvalStrategies, type ApprovalStrategy } from './approvalStrategies';

/** Shape of Organization.config (JSON column). Validated, with safe defaults, on every read. */
export const orgConfigSchema = z.object({
  branding: z
    .object({
      displayName: z.string().min(1).max(80).optional(),
      shortName: z.string().min(1).max(4).optional(),
      primaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).default('#1f4e79'),
    })
    .default({ primaryColor: '#1f4e79' }),
  approval: z
    .object({
      strategy: z.enum(Object.keys(approvalStrategies) as [string, ...string[]]).default('standard'),
    })
    .default({ strategy: 'standard' }),
  materials: z
    .object({ updateDueDays: z.number().int().min(1).max(90).default(3) })
    .default({ updateDueDays: 3 }),
});

export type OrgConfigData = z.infer<typeof orgConfigSchema>;

export interface OrgSettings {
  id: string;
  slug: string;
  name: string;
  branding: { displayName: string; shortName: string; primaryColor: string };
  approval: ApprovalStrategy;
  /** Days a team has to update a material after an approved change makes it outdated. */
  materialUpdateDays: number;
}

/**
 * Factory pattern: turns a raw organisation row into ready-to-use settings
 * (validated branding + the approval strategy object). Callers never parse config themselves,
 * so onboarding organisation #100 is a data change, not a code change.
 */
export class OrgConfigFactory {
  static create(org: { id: string; slug: string; name: string; config: unknown }): OrgSettings {
    const parsed = orgConfigSchema.safeParse(org.config ?? {});
    // A broken config must not take the org offline: fall back to defaults and log it.
    const config: OrgConfigData = parsed.success ? parsed.data : orgConfigSchema.parse({});
    if (!parsed.success) {
      console.warn(`[org-config] invalid config for org ${org.slug}; using defaults`);
    }
    const displayName = config.branding.displayName ?? org.name;
    return {
      id: org.id,
      slug: org.slug,
      name: org.name,
      branding: {
        displayName,
        shortName: config.branding.shortName ?? displayName.slice(0, 2).toUpperCase(),
        primaryColor: config.branding.primaryColor,
      },
      approval: approvalStrategies[config.approval.strategy](),
      materialUpdateDays: config.materials.updateDueDays,
    };
  }

  /** Public, client-safe view of the settings. */
  static toPublic(settings: OrgSettings) {
    return {
      id: settings.id,
      slug: settings.slug,
      name: settings.name,
      branding: settings.branding,
      approval: { strategy: settings.approval.name, description: settings.approval.description },
    };
  }
}
