import { describe, expect, it } from 'vitest';
import { AppError } from '../../lib/errors';
import { OrgConfigFactory } from './orgConfig';

const org = (config: unknown) => ({ id: 'org1', slug: 'acme', name: 'Acme', config });

describe('OrgConfigFactory + approval strategies', () => {
  it('builds branding and the configured strategy', () => {
    const s = OrgConfigFactory.create(org({ branding: { primaryColor: '#2f5d50', shortName: 'AC' }, approval: { strategy: 'strict' } }));
    expect(s.branding).toEqual({ displayName: 'Acme', shortName: 'AC', primaryColor: '#2f5d50' });
    expect(s.approval.name).toBe('strict');
  });

  it('falls back to safe defaults when config is invalid', () => {
    const s = OrgConfigFactory.create(org({ approval: { strategy: 'no-such-policy' } }));
    expect(s.approval.name).toBe('standard');
    expect(s.branding.primaryColor).toBe('#1f4e79');
  });

  it('standard: comment required only for rejection', () => {
    const { approval } = OrgConfigFactory.create(org({ approval: { strategy: 'standard' } }));
    expect(() => approval.validate({ decision: 'APPROVED' })).not.toThrow();
    expect(() => approval.validate({ decision: 'REJECTED', comment: '  ' })).toThrow(AppError);
    expect(() => approval.validate({ decision: 'REJECTED', comment: 'Not signed off' })).not.toThrow();
  });

  it('strict: comment required for every decision', () => {
    const { approval } = OrgConfigFactory.create(org({ approval: { strategy: 'strict' } }));
    expect(() => approval.validate({ decision: 'APPROVED' })).toThrow(AppError);
    expect(() => approval.validate({ decision: 'APPROVED', comment: 'OK per client call' })).not.toThrow();
  });

  it('materials: 3 days to update by default, configurable per organisation', () => {
    expect(OrgConfigFactory.create(org({})).materialUpdateDays).toBe(3);
    expect(OrgConfigFactory.create(org({ materials: { updateDueDays: 7 } })).materialUpdateDays).toBe(7);
  });
});
