import { describe, expect, it } from 'vitest';
import { can } from './permissions';

describe('role permissions', () => {
  it('only designers upload', () => {
    expect(can('DESIGNER', 'document:upload')).toBe(true);
    expect(can('REVIEWER', 'document:upload')).toBe(false);
    expect(can('MARKETING', 'document:upload')).toBe(false);
  });

  it('only reviewers decide changes', () => {
    expect(can('REVIEWER', 'change:review')).toBe(true);
    expect(can('DESIGNER', 'change:review')).toBe(false);
    expect(can('MARKETING', 'change:review')).toBe(false);
  });

  it('marketing sees the approved feed and alerts but not the pending review queue', () => {
    expect(can('MARKETING', 'feed:read')).toBe(true);
    expect(can('MARKETING', 'notification:read')).toBe(true);
    expect(can('MARKETING', 'review:read')).toBe(false);
  });

  it('everyone sees the materials tracker, only marketing manages it', () => {
    expect((['DESIGNER', 'REVIEWER', 'MARKETING'] as const).every((r) => can(r, 'material:read'))).toBe(true);
    expect(can('MARKETING', 'material:manage')).toBe(true);
    expect(can('DESIGNER', 'material:manage')).toBe(false);
    expect(can('REVIEWER', 'material:manage')).toBe(false);
  });
});
